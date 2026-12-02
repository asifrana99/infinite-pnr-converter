import type { GdsId, GdsParser, LineResult, ParseIssue, ParseResult, RawSegment, Ticket } from "../../types/pnr";
import { amadeus } from "./gds/amadeus";
import { sabre } from "./gds/sabre";
import { galileo } from "./gds/galileo";
import { worldspan } from "./gds/worldspan";
import { ARR_TERMINAL_RE, buildFromMatch, DEP_TERMINAL_RE, extractOperatedBy, TOLERANT_SEGMENT_RE } from "./shared";
import { detectGds, emptyScores, type GdsScores } from "./detector";
import { parsePassengerLine } from "./passengers";

import { MAX_INPUT_CHARS } from "./limits";
export { MAX_INPUT_CHARS };
export const GDS_PARSERS: Record<GdsId, GdsParser> = { amadeus, sabre, galileo, worldspan };

const AL = String.raw`(?:[A-Z]{2}|[A-Z]\d|\d[A-Z])`;
/** Start of a flight line: number, airline, flight number. Used to spot wrapped and unsupported lines. */
const SEGMENT_START = new RegExp(String.raw`^\s*(?:\d{1,3}\.?\s+)?\*?${AL}\s*\*?\d{1,4}`);
/** Looks like a flight line (number, airline + flight, then a date somewhere). */
const SEGMENT_LOOKING = new RegExp(
  String.raw`^\s*(?:\d{1,3}\.?\s+)?\*?${AL}\s*\*?\d{1,4}[A-Z]?\s.*\b\d{1,2}[A-Z]{3}\b`,
);
const ARNK_RE = /^\s*\d{1,3}\.?\s+ARNK\b/;
const OPEN_RE = new RegExp(
  String.raw`^\s*\d{1,3}\.?\s+\*?(${AL})\s*(\d{1,4})?\s*[A-Z]?\s+OPEN\b(?:\s+([A-Z]{3})\s*[-/]?\s*([A-Z]{3}))?`,
);
const NON_AIR_RE = /^\s*\d{1,3}\.?\s+(HHL|HTL|CAR|CCR|TUR|TOUR|MIS|OTH|INS|RAIL|ATX|SUR|CRU)\b/;
const OPERATED_LINE_RE = /^\s*\/?\s*OPERATED\s+BY\b/;
const BAG_KEYWORD_RE = /\bBAG(?:GAGE|S)?\b/;
const BAG_ONLY_RE = /^\s*\d{1,2}\s?(?:PCS?|KGS?|K)\s*$/;
const BAG_VALUE_RE = /\b(\d{1,2})\s?(PIECES?|PCS?|P|KGS?|K)\b/;
const CITY_PAIR_RE = /\b([A-Z]{3})([A-Z]{3})\b/g;
const LOCATOR_RE =
  /^\s*(?:(?:PNR|RLOC|LOCATOR|BOOKING REF(?:ERENCE)?)\s*[:\s]\s*)([A-Z0-9]{6})\b|^\s*([A-Z0-9]{6})\s*$/;

/**
 * Travel-document and personal contact data (passport, visa, address, ID, emergency contact, contact
 * phone/email). These lines are skipped without storing any of their content, so they can never reach
 * the itinerary, PDF, WhatsApp text or download.
 */
const SENSITIVE_RE =
  /\b(?:DOCS|DOCA|DOCO|FOID|PSPT|PCTC|CTCM|CTCE|CTCH)\b|SSRDOC|SSRFOID|\bP\/[A-Z]{3}\/[A-Z0-9]{5,}\//;
/** Amadeus header: RP/OFFICE/OFFICE ... record locator at the end. */
const AMADEUS_RP_RE = /^\s*RP\/\S+/;
const AMADEUS_RP_LOCATOR_RE = /\s([A-Z0-9]{6})\s*$/;
/** Galileo booking header: "ABC123/AB LHEOU AG ...". */
const GALILEO_HEADER_RE = /^\s*([A-Z0-9]{6})\/[A-Z0-9]{2}\s+[A-Z0-9]{3,}/;
/** Ticket lines (Amadeus FA/FB): "FA PAX 157-0000000001/ETQR/PKR285000/...". */
const TICKET_RE = /^\s*(?:\d{1,3}\s+)?F[AB]\s+(?:(PAX|INF)\s+)?(\d{3})-?(\d{10})\b/;
/** Element lines that are never flights: Amadeus element codes (with or without a line number). */
const AMADEUS_ELEMENT_RE =
  /^\s*\d{1,3}\s+(?:AP[A-Z]?|AB|AM|TK|SSR|OSI|RM[A-Z]?|RC|RI[ARZ]?|RX|F[ABDEGHKMOPSTVZ]|OP[A-Z]?|SK|RF|ES|TT)\b/;
const GENERIC_ELEMENT_RE =
  /^\s*(?:\d{1,3}\s*\.\s*)?(?:SSR|OSI|RM[A-Z]?|TKT|TKTG|FONE|ADRS|DELI|RMKS|NP|SI|PHONE|PH|FF|SRV|RF)\b/;
const SABRE_SECTION_RE =
  /^\s*(TKT\/TIME LIMIT|PHONES|RECEIVED FROM|GENERAL FACTS|PASSENGER DETAIL FIELD|TICKET RECORD|PRICE QUOTE RECORD|REMARKS|SECURITY INFO)\b/;
const GALILEO_LINE_RE = /^\s*(?:FONE-|TKTG-|ADRS-|DELI-|RMKS-|\*\* THIS BF|\*\*\* )/;

/**
 * Normalise one pasted line so that what looks identical on screen parses identically:
 * - compatibility forms (full-width letters and digits) to plain ASCII (NFKC);
 * - invisible characters removed (zero-width spaces/joiners, BOM, soft hyphen);
 * - every dash variant (en/em dash, non-breaking hyphen, minus sign, …) to "-": text copied through
 *   WhatsApp, email or Word often turns "LHE-DOH" into "LHE–DOH";
 * - tabs and unusual spaces to plain spaces, then upper case;
 * - copy-paste bullets ("- 1 EK…", "> 1 EK…") stripped and "1)" / "1-" / "1:" numbering turned into "1 ".
 * A dot after the number is kept because it is a Galileo marker.
 */
export function normalizeLine(s: string): string {
  return s
    .normalize("NFKC")
    .replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, "")
    .replace(/[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/g, "-")
    .replace(/[\t\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g, " ")
    .toUpperCase()
    .replace(/^\s*[-\u2022>]+\s*(?=\d)/, "")
    .replace(/^(\s*\d{1,3})[)\]:-]\s*(?=[*A-Z0-9])/, "$1 ");
}

function bagValue(line: string): string | undefined {
  const m = BAG_VALUE_RE.exec(line);
  if (!m) return undefined;
  return `${Number(m[1])}${m[2].startsWith("P") ? "PC" : "K"}`;
}

function parseTicket(line: string, n: number): Ticket | null {
  const m = TICKET_RE.exec(line);
  if (!m) return null;
  const t: Ticket = { number: `${m[2]}-${m[3]}`, kind: m[1] === "INF" ? "INF" : "PAX", line: n };
  const fields = line.slice(m[0].length).split("/");
  for (const f of fields.slice(1, 4)) {
    const fare = /^([A-Z]{3})(\d+(?:\.\d{1,2})?)$/.exec(f.trim());
    if (fare) {
      t.fare = { currency: fare[1], amount: Number(fare[2]) };
      break;
    }
  }
  const pax = /\/P(\d{1,2})\b/.exec(line);
  if (pax) t.passengerRef = Number(pax[1]);
  const segs = /\/S(\d[\d,-]*)\s*$/.exec(line);
  if (segs) t.segments = segs[1];
  return t;
}

/**
 * Fingerprints on a flight line, whichever layout read it (also lines copied without their number):
 * Sabre "LHEDOH*HK1", "/DCBA*ABC123" and a trailing "/E"; Galileo "1." numbering; Amadeus "LHE-DOH".
 */
function addLineEvidence(raw: string, scores: GdsScores) {
  if (/[A-Z]{3}\*[A-Z]{2}\d/.test(raw)) scores.sabre += 2;
  if (/\/DC[A-Z0-9]{2}\*/.test(raw)) scores.sabre += 2;
  if (/\s\/E\s*$/.test(raw)) scores.sabre += 1;
  if (/^\s*\d{1,3}\.\s/.test(raw)) scores.galileo += 1;
  if (/\s[A-Z]{3}-[A-Z]{3}\s/.test(raw)) scores.amadeus += 1;
}

interface BagLine {
  line: number;
  value: string;
  pairs: string[];
  /** Index of the segment this line directly follows, if any. */
  follows?: number;
}

export function parsePnr(input: string, opts: { gds?: GdsId } = {}): ParseResult {
  const result: ParseResult = {
    input,
    gds: { detected: "unknown", confidence: "none" },
    segments: [],
    passengers: [],
    passengerDetails: [],
    tickets: [],
    errors: [],
    warnings: [],
    notes: [],
  };
  if (!input.trim()) {
    result.errors.push({ code: "EMPTY_INPUT", message: "Paste a PNR to convert." });
    return result;
  }
  if (input.length > MAX_INPUT_CHARS) {
    result.errors.push({ code: "INPUT_TOO_LARGE", message: `Input is over ${MAX_INPUT_CHARS} characters.` });
    return result;
  }

  const lines = input.split(/\r\n|\r|\n/).map(normalizeLine);
  const scores: GdsScores = emptyScores();
  const forced = opts.gds ? GDS_PARSERS[opts.gds] : undefined;
  const bags: BagLine[] = [];
  let last: RawSegment | undefined;
  let lastWasSegment = false;
  let pendingSurface = false;
  let documentsNoted = false;

  /** Every GDS layout is tried (for evidence), then the tolerant structural layout. */
  const tryParse = (line: string, n: number): { r: LineResult; which: GdsId | "tolerant" } | null => {
    for (const p of Object.values(GDS_PARSERS)) {
      const r = p.parseLine(line, n);
      if (r) return { r, which: p.id };
    }
    const r = buildFromMatch(TOLERANT_SEGMENT_RE, line, n);
    return r ? { r, which: "tolerant" } : null;
  };

  for (let i = 0; i < lines.length; i++) {
    const n = i + 1,
      line = lines[i];
    if (!line.trim()) continue;

    // 1. Flight lines.
    let hit = SENSITIVE_RE.test(line) ? null : tryParse(line, n);
    // Wrapped copy-paste: a flight line broken over two lines. Join with the next line only if that makes a valid segment.
    if (!hit?.r.segment && SEGMENT_START.test(line) && !ARNK_RE.test(line) && i + 1 < lines.length) {
      const next = lines[i + 1];
      if (next.trim() && !SEGMENT_START.test(next) && !ARNK_RE.test(next) && !parsePassengerLine(next, n + 1)) {
        const joined = tryParse(`${line.trimEnd()} ${next.trim()}`, n);
        if (joined?.r.segment) {
          joined.r.segment.continuationLines = [n + 1];
          hit = joined;
          i++;
        }
      }
    }
    if (hit?.r.segment) {
      const seg = hit.r.segment;
      if (pendingSurface && result.segments.length) seg.afterSurface = true;
      pendingSurface = false;
      if (seg.passive)
        result.notes.push({
          kind: "passive-segment",
          line: n,
          message: `Line ${n}: status GK is a passive segment (recorded for reference, not a live airline booking).`,
        });
      result.segments.push(seg);
      // A GDS layout match is the evidence; fingerprints only score lines read by the tolerant layout
      // (e.g. Sabre lines copied without their number), so one line is never counted twice.
      if (hit.which !== "tolerant") scores[hit.which] += 2;
      else addLineEvidence(seg.raw, scores);
      last = seg;
      lastWasSegment = true;
      continue;
    }
    if (hit?.r.issue) {
      result.errors.push(hit.r.issue);
      lastWasSegment = false;
      continue;
    }

    // 2. Travel documents and personal contact data: never kept.
    if (SENSITIVE_RE.test(line)) {
      if (!documentsNoted)
        result.notes.push({
          kind: "documents-hidden",
          line: n,
          message: "Passport, ID and personal contact lines were found. They are never shown, shared or saved.",
        });
      documentsNoted = true;
      lastWasSegment = false;
      continue;
    }

    // 3. Segments that are not flights.
    if (ARNK_RE.test(line)) {
      pendingSurface = true;
      lastWasSegment = false;
      result.notes.push({
        kind: "surface-segment",
        line: n,
        message: `Line ${n}: ARNK (surface segment / arrival unknown) skipped; travel between these airports is not a flight.`,
      });
      continue;
    }
    const open = OPEN_RE.exec(line);
    if (open) {
      pendingSurface = true;
      lastWasSegment = false;
      const route = open[3] && open[4] ? ` ${open[3]}–${open[4]}` : "";
      result.notes.push({
        kind: "open-segment",
        line: n,
        message: `Line ${n}: open segment${route} (${open[1]}, no date booked) skipped; it is not shown as a flight.`,
      });
      continue;
    }
    const nonAir = NON_AIR_RE.exec(line);
    if (nonAir) {
      lastWasSegment = false;
      result.notes.push({
        kind: "non-air-segment",
        line: n,
        message: `Line ${n}: ${nonAir[1]} (hotel, car, rail or other non-flight segment) skipped.`,
      });
      continue;
    }

    // 4. Lines that belong to the flight above.
    if (OPERATED_LINE_RE.test(line)) {
      const op = extractOperatedBy(line);
      if (last && op && !last.operatedBy) last.operatedBy = op;
      continue; // keep lastWasSegment
    }
    const dt = DEP_TERMINAL_RE.exec(line),
      at = ARR_TERMINAL_RE.exec(line);
    if ((dt || at) && last) {
      if (dt && !last.departureTerminal) last.departureTerminal = dt[1];
      if (at && !last.arrivalTerminal) last.arrivalTerminal = at[1];
      continue;
    }
    if (BAG_KEYWORD_RE.test(line) || BAG_ONLY_RE.test(line)) {
      const value = bagValue(line);
      if (value) {
        bags.push({
          line: n,
          value,
          pairs: [...line.matchAll(CITY_PAIR_RE)].map((m) => m[1] + m[2]),
          follows: lastWasSegment ? result.segments.length - 1 : undefined,
        });
        lastWasSegment = false;
        continue;
      }
    }
    lastWasSegment = false;

    // 5. Passengers.
    const pax = parsePassengerLine(line, n);
    if (pax) {
      result.passengerDetails.push(...pax);
      result.passengers.push(...pax.map((p) => p.name));
      continue;
    }

    // 6. Headers, tickets and other PNR elements: recognised, used as format evidence, never flagged.
    if (AMADEUS_RP_RE.test(line)) {
      scores.amadeus += 3;
      const loc = AMADEUS_RP_LOCATOR_RE.exec(line);
      if (loc && !result.recordLocator && /\d/.test(loc[1]) && /[A-Z]/.test(loc[1])) result.recordLocator = loc[1];
      continue;
    }
    const ticket = parseTicket(line, n);
    if (ticket) {
      scores.amadeus += 1;
      if (!result.tickets.some((t) => t.number === ticket.number)) result.tickets.push(ticket);
      continue;
    }
    if (AMADEUS_ELEMENT_RE.test(line)) {
      scores.amadeus += 1;
      continue;
    }
    if (SABRE_SECTION_RE.test(line)) {
      scores.sabre += 2;
      continue;
    }
    if (GALILEO_LINE_RE.test(line)) {
      scores.galileo += 2;
      continue;
    }
    const gh = GALILEO_HEADER_RE.exec(line);
    if (gh) {
      scores.galileo += 1;
      result.recordLocator ??= gh[1];
      continue;
    }
    if (GENERIC_ELEMENT_RE.test(line)) continue;

    // 7. Booking reference on its own line.
    const loc = LOCATOR_RE.exec(line);
    if (loc && !result.recordLocator && (loc[1] || (/\d/.test(loc[2]) && /[A-Z]/.test(loc[2])))) {
      result.recordLocator = loc[1] ?? loc[2];
      continue;
    }

    // 8. Looks like a flight but could not be read: report it, keep converting the rest.
    if (SEGMENT_LOOKING.test(line)) {
      result.errors.push({
        code: "UNSUPPORTED_SEGMENT_LINE",
        line: n,
        message: `Line ${n} looks like a flight but could not be read (check the date, airports, status and both times).`,
      });
    }
  }

  assignBaggage(bags, result);

  const det = detectGds(scores, GDS_PARSERS, { forced, segmentCount: result.segments.length });
  result.gds = det.gds;
  result.errors.push(...det.errors);
  result.warnings.push(...det.warnings);
  if (!result.segments.length && !result.errors.length)
    result.errors.push({
      code: "NO_SEGMENTS",
      message: "No flight segments were found. Paste the segment lines from your GDS screen.",
    });
  return result;
}

/**
 * Best-effort baggage association: a city pair in the baggage line wins; otherwise the
 * segment the line directly follows; otherwise it applies to the booking as a whole.
 */
function assignBaggage(bags: BagLine[], result: ParseResult) {
  for (const b of bags) {
    const byPair = result.segments.filter((s) => b.pairs.includes(s.origin + s.destination));
    if (byPair.length) {
      for (const s of byPair) s.baggage ??= b.value;
    } else if (b.follows !== undefined) {
      result.segments[b.follows].baggage ??= b.value;
    } else {
      result.baggage ??= b.value;
      if (result.segments.length)
        result.notes.push({
          kind: "baggage-unassigned",
          line: b.line,
          message: `Line ${b.line}: baggage ${b.value} could not be tied to one flight; shown for the whole booking.`,
        });
    }
  }
}

export type { RawSegment, ParseIssue };
