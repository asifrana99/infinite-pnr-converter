import type { GdsId, GdsParser, LineResult, ParseIssue, ParseResult, RawSegment } from "../../types/pnr";
import { amadeus } from "./gds/amadeus";
import { sabre } from "./gds/sabre";
import { galileo } from "./gds/galileo";
import { worldspan } from "./gds/worldspan";
import { buildFromMatch, extractOperatedBy, RE } from "./shared";
import { detectGds, type LayoutKind } from "./detector";
import { parsePassengerLine } from "./passengers";

import { MAX_INPUT_CHARS } from "./limits";
export { MAX_INPUT_CHARS };
export const GDS_PARSERS: Record<GdsId, GdsParser> = { amadeus, sabre, galileo, worldspan };

// Layout with no GDS-specific marker (e.g. "1 EK 621 K 12OCT LHEDXB HK1 0900 1100"). Parsed, but GDS stays "unknown".
const GENERIC_RE = new RegExp(
  String.raw`^\s*(?<seq>\d+)\.?\s+${RE.airline}(?<flight>\d{1,4})\s*(?<cls>[A-Z])\s+(?<date>\d{2}[A-Z]{3})\s+(?:\d\s+)?(?<origin>[A-Z]{3})(?<dest>[A-Z]{3})\s+${RE.status}\s+(?<dep>\d{3,4}[AP]?)\s+(?<arr>\d{3,4}[AP]?)${RE.offset}`,
);
/** Start of a flight line: number, airline, flight number. Used to spot wrapped and unsupported lines. */
const SEGMENT_START = /^\s*\d+\.?\s+\*?(?:[A-Z]{2}|[A-Z]\d|\d[A-Z])\s*\*?\d{1,4}/;
const SEGMENT_LOOKING = /^\s*\d+\.?\s+\*?(?:[A-Z]{2}|[A-Z]\d|\d[A-Z])\s*\*?\d{1,4}[A-Z]?\s.*\d{2}[A-Z]{3}/;
const ARNK_RE = /^\s*\d+\.?\s+ARNK\b/;
const OPERATED_LINE_RE = /^\s*\/?\s*OPERATED\s+BY\b/;
const DEP_TERMINAL_RE = /\bDEP(?:ART(?:URE|S)?)?\b[^A-Z0-9]*(?:FROM\s+)?TERMINAL\s*[:-]?\s*([A-Z0-9]{1,3})\b/;
const ARR_TERMINAL_RE = /\bARR(?:IV(?:AL|ES|E))?\b[^A-Z0-9]*(?:AT\s+)?TERMINAL\s*[:-]?\s*([A-Z0-9]{1,3})\b/;
const BAG_KEYWORD_RE = /\bBAG(?:GAGE|S)?\b/;
const BAG_ONLY_RE = /^\s*\d{1,2}\s?(?:PCS?|KGS?|K)\s*$/;
const BAG_VALUE_RE = /\b(\d{1,2})\s?(PIECES?|PCS?|P|KGS?|K)\b/;
const CITY_PAIR_RE = /\b([A-Z]{3})([A-Z]{3})\b/g;
const LOCATOR_RE =
  /^\s*(?:(?:PNR|RLOC|LOCATOR|BOOKING REF(?:ERENCE)?)\s*[:\s]\s*)([A-Z0-9]{6})\b|^\s*([A-Z0-9]{6})\s*$/;
const AMADEUS_RP_RE = /^\s*RP\/\S+.*\s([A-Z0-9]{6})\s*$/;

/**
 * Normalise one pasted line: tabs and no-break spaces to spaces, upper case,
 * strip copy-paste bullets ("- 1 EK…", "> 1 EK…") and turn "1)" / "1-" / "1:" numbering into "1 ".
 * A dot after the number is kept because it is a Galileo marker.
 */
export function normalizeLine(s: string): string {
  return s
    .replace(/[\t ]/g, " ")
    .toUpperCase()
    .replace(/^\s*[-–—•>]+\s*(?=\d)/, "")
    .replace(/^(\s*\d{1,3})[)\]:-]\s*(?=[*A-Z0-9])/, "$1 ");
}

function bagValue(line: string): string | undefined {
  const m = BAG_VALUE_RE.exec(line);
  if (!m) return undefined;
  return `${Number(m[1])}${m[2].startsWith("P") ? "PC" : "K"}`;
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
  const kinds: LayoutKind[] = [];
  const forced = opts.gds ? GDS_PARSERS[opts.gds] : undefined;
  const bags: BagLine[] = [];
  let last: RawSegment | undefined;
  let lastWasSegment = false;
  let pendingSurface = false;

  const tryParse = (line: string, n: number): { r: LineResult; which: LayoutKind } | null => {
    if (forced) {
      const r = forced.parseLine(line, n);
      return r ? { r, which: forced.id } : null;
    }
    for (const p of Object.values(GDS_PARSERS)) {
      const r = p.parseLine(line, n);
      if (r) return { r, which: p.id };
    }
    const r = buildFromMatch(GENERIC_RE, line, n);
    return r ? { r, which: "generic" } : null;
  };

  for (let i = 0; i < lines.length; i++) {
    const n = i + 1,
      line = lines[i];
    if (!line.trim()) continue;

    let hit = tryParse(line, n);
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
      kinds.push(hit.which);
      last = seg;
      lastWasSegment = true;
      continue;
    }
    if (hit?.r.issue) {
      result.errors.push(hit.r.issue);
      lastWasSegment = false;
      continue;
    }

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
    if (OPERATED_LINE_RE.test(line)) {
      const op = extractOperatedBy(line);
      if (last && op && !last.operatedBy) last.operatedBy = op;
      continue; // belongs to the segment above, keep lastWasSegment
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
    const pax = parsePassengerLine(line, n);
    if (pax) {
      result.passengerDetails.push(...pax);
      result.passengers.push(...pax.map((p) => p.name));
      continue;
    }
    const rp = AMADEUS_RP_RE.exec(line);
    if (rp && !result.recordLocator) {
      result.recordLocator = rp[1];
      continue;
    }
    const loc = LOCATOR_RE.exec(line);
    if (loc && !result.recordLocator && (loc[1] || (/\d/.test(loc[2]) && /[A-Z]/.test(loc[2])))) {
      result.recordLocator = loc[1] ?? loc[2];
      continue;
    }
    if (SEGMENT_LOOKING.test(line)) {
      result.errors.push({
        code: "UNSUPPORTED_SEGMENT_LINE",
        line: n,
        message: forced
          ? `Line ${n} does not match the ${forced.label} segment layout. Try Auto-detect or another GDS.`
          : `Line ${n} looks like a flight segment but its layout is not supported yet.`,
      });
    }
  }

  assignBaggage(bags, result);

  const det = detectGds(kinds, GDS_PARSERS, { forced, segmentCount: result.segments.length });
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
