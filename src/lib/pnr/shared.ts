import type { DayMonth, GdsId, LineResult, LocalTime, RawSegment } from "../../types/pnr";

const MONTHS: Record<string, number> = {
  JAN: 1,
  FEB: 2,
  MAR: 3,
  APR: 4,
  MAY: 5,
  JUN: 6,
  JUL: 7,
  AUG: 8,
  SEP: 9,
  OCT: 10,
  NOV: 11,
  DEC: 12,
};

/**
 * Regex fragments shared by every GDS layout. Each layout still owns its full regex;
 * these only keep the common pieces identical so one layout cannot drift from another.
 */
export const RE = {
  /** Airline designator: two letters, or letter+digit / digit+letter (9P, 3U, G9). Never two digits. Optional codeshare `*` either side. */
  airline: String.raw`(?<cs>\*)?(?<airline>[A-Z]{2}|[A-Z]\d|\d[A-Z])\s*(?<cs2>\*)?\s*`,
  /** Origin + destination: joined (LHEDOH) or separated by a hyphen, slash or spaces (LHE-DOH, LHE/DOH, LHE DOH). */
  route: String.raw`(?<origin>[A-Z]{3})\s*[-/]?\s*(?<dest>[A-Z]{3})`,
  /** Status code + seat count, with an optional single space between them (HK1, HK 2, GK10). */
  status: String.raw`(?<status>[A-Z]{2})\s?(?<seats>\d{1,3})`,
  /** Arrival day offset printed after the arrival time: +1, -1, #1 (# means +). */
  offset: String.raw`(?:\s*(?<sign>[+#-])(?<plus>\d))?`,
};

/**
 * Tolerant segment layout used when no GDS-specific layout matches: recognises a flight line by its
 * structure (optional line number, airline + flight, optional class, date, optional weekday, two airport codes,
 * status + seats, two times) whatever the spacing, separators or 12h/24h clock.
 */
export const TOLERANT_SEGMENT_RE = new RegExp(
  String.raw`^\s*(?:(?<seq>\d{1,3})(?:\.\s*|\s+))?${RE.airline}(?<flight>\d{1,4})\s*(?<cls>[A-Z])?\s+(?:[A-Z]{2}(?=\d))?(?<date>\d{1,2}[A-Z]{3})\s+(?:(?<dow>[1-7]|[A-Z]{1,2})\s+)?${RE.route}\s*\*?\s*${RE.status}\s+(?<dep>\d{3,4}[APNM]?)\s+(?<arr>\d{3,4}[APNM]?)${RE.offset}`,
);

export function parseDayMonth(s: string): DayMonth | null {
  const m = /^(\d{1,2})([A-Z]{3})$/.exec(s.toUpperCase());
  if (!m) return null;
  const day = Number(m[1]),
    month = MONTHS[m[2]];
  return month && day >= 1 && day <= 31 ? { day, month } : null;
}

/** "0900" (24h), or 12h "955A" / "130P"; "N" = noon and "M" = midnight variants of P and A. */
export function parseTime(s: string): LocalTime | null {
  const m = /^(\d{3,4})([APNM])?$/.exec(s.toUpperCase());
  if (!m) return null;
  const n = Number(m[1]),
    h = Math.floor(n / 100),
    mi = n % 100;
  if (mi > 59) return null;
  if (m[2]) {
    const pm = m[2] === "P" || m[2] === "N";
    return h >= 1 && h <= 12 ? { hour: (h % 12) + (pm ? 12 : 0), minute: mi } : null;
  }
  return m[1].length === 4 && h < 24 ? { hour: h, minute: mi } : null;
}

const OPERATED_BY_RE = /\bOPERATED\s+BY\s*[:/-]?\s*(.+?)\s*$/;

/** Text after "OPERATED BY", cleaned of separators; undefined when absent or empty. */
export function extractOperatedBy(text: string): string | undefined {
  const m = OPERATED_BY_RE.exec(text);
  const v = m?.[1].replace(/^[/:\s-]+/, "").trim();
  return v ? v : undefined;
}

export const DEP_TERMINAL_RE = /\bDEP(?:ART(?:URE|S)?)?\b[^A-Z0-9]*(?:FROM\s+)?TERMINAL\s*[:-]?\s*([A-Z0-9]{1,3})\b/;
export const ARR_TERMINAL_RE = /\bARR(?:IV(?:AL|ES|E))?\b[^A-Z0-9]*(?:AT\s+)?TERMINAL\s*[:-]?\s*([A-Z0-9]{1,3})\b/;
const MEAL_RE = /\bMEALS?\s*[:/-]?\s*([A-Z]{1,2})\b/;
/** Airline booking reference on the flight line: Amadeus "QR/ABC123", Sabre "/DCBA*ABC123". */
const AIRLINE_LOCATOR_RE = /\b([A-Z0-9]{2})\/([A-Z0-9]{6})\b|\/DC([A-Z0-9]{2})\*([A-Z0-9]{5,8})\b/;
/** IATA aircraft type codes: three characters with at least one digit (320, 77W, 32N, 388, E90, AT7). */
const AIRCRAFT_RE = /^(?=[0-9A-Z]{3}$)(?=.*\d)(?![A-Z]{2}\d$)[0-9A-Z]{3}$/;

/** Shared tail builder used by every GDS layout (each supplies its own regex). */
export function buildFromMatch(re: RegExp, line: string, lineNumber: number): LineResult | null {
  const m = re.exec(line);
  if (!m || !m.groups) return null;
  const g = m.groups;
  const date = parseDayMonth(g.date);
  if (!date)
    return {
      issue: {
        code: "INVALID_DATE",
        message: `Line ${lineNumber}: "${g.date}" is not a valid date.`,
        line: lineNumber,
      },
    };
  const dep = parseTime(g.dep),
    arr = parseTime(g.arr);
  if (!dep || !arr)
    return {
      issue: {
        code: "INVALID_TIME",
        message: `Line ${lineNumber}: could not read departure/arrival times.`,
        line: lineNumber,
      },
    };

  let rest = line.slice(m[0].length);
  const operatedBy = extractOperatedBy(rest);
  if (operatedBy) rest = rest.replace(/\/?\s*OPERATED\s+BY.*$/, "");
  // Arrival date printed right after the times (Amadeus: "0325 0535   15DEC").
  const arrDateMatch = /^\s+(\d{1,2}[A-Z]{3})\b/.exec(rest);
  const arrDate = arrDateMatch ? (parseDayMonth(arrDateMatch[1]) ?? undefined) : undefined;
  const tokens = rest.trim().split(/\s+/).filter(Boolean);
  const aircraft = [...tokens].reverse().find((t) => AIRCRAFT_RE.test(t));
  const offset = g.plus ? Number(g.plus) * (g.sign === "-" ? -1 : 1) : undefined;

  const seg: RawSegment = {
    lineNumber,
    airlineCode: g.airline,
    flightNumber: g.flight,
    bookingClass: g.cls || undefined,
    date,
    origin: g.origin,
    destination: g.dest,
    status: g.status,
    seats: Number(g.seats),
    depTime: dep,
    arrTime: arr,
    arrDayOffset: offset,
    arrDate,
    aircraftCode: aircraft,
    raw: line.trim(),
  };
  if (g.cs || g.cs2) seg.codeshare = true;
  if (operatedBy) seg.operatedBy = operatedBy;
  if (g.status === "GK") seg.passive = true;
  const dt = DEP_TERMINAL_RE.exec(rest),
    at = ARR_TERMINAL_RE.exec(rest);
  if (dt) seg.departureTerminal = dt[1];
  if (at) seg.arrivalTerminal = at[1];
  const meal = MEAL_RE.exec(rest);
  if (meal) seg.meal = meal[1];
  const loc = AIRLINE_LOCATOR_RE.exec(rest);
  if (loc && (loc[1] ?? loc[3]) === g.airline) seg.airlineLocator = loc[2] ?? loc[4];
  return { segment: seg };
}

export const tag = (id: GdsId) => id;
