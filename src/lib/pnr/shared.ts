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
  /** Status code + seat count, with an optional single space between them (HK1, HK 2, GK10). */
  status: String.raw`(?<status>[A-Z]{2})\s?(?<seats>\d{1,3})`,
  /** Arrival day offset printed after the arrival time: +1, -1, #1 (# means +). */
  offset: String.raw`(?:\s*(?<sign>[+#-])(?<plus>\d))?`,
};

export function parseDayMonth(s: string): DayMonth | null {
  const day = Number(s.slice(0, 2)),
    month = MONTHS[s.slice(2).toUpperCase()];
  return month && day >= 1 && day <= 31 ? { day, month } : null;
}

/** "0900" (24h) or "955A" / "130P" (12h). */
export function parseTime(s: string): LocalTime | null {
  const m = /^(\d{3,4})([AP])?$/.exec(s.toUpperCase());
  if (!m) return null;
  const n = Number(m[1]),
    h = Math.floor(n / 100),
    mi = n % 100;
  if (mi > 59) return null;
  if (m[2]) return h >= 1 && h <= 12 ? { hour: (h % 12) + (m[2] === "P" ? 12 : 0), minute: mi } : null;
  return m[1].length === 4 && h < 24 ? { hour: h, minute: mi } : null;
}

const OPERATED_BY_RE = /\bOPERATED\s+BY\s*[:/-]?\s*(.+?)\s*$/;

/** Text after "OPERATED BY", cleaned of separators; undefined when absent or empty. */
export function extractOperatedBy(text: string): string | undefined {
  const m = OPERATED_BY_RE.exec(text);
  const v = m?.[1].replace(/^[/:\s-]+/, "").trim();
  return v ? v : undefined;
}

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
  const arrDateMatch = /^\s+(\d{2}[A-Z]{3})\b/.exec(rest);
  const arrDate = arrDateMatch ? (parseDayMonth(arrDateMatch[1]) ?? undefined) : undefined;
  const ac = /\s([0-9][0-9A-Z]{2})\s*$/.exec(rest);
  const offset = g.plus ? Number(g.plus) * (g.sign === "-" ? -1 : 1) : undefined;

  const seg: RawSegment = {
    lineNumber,
    airlineCode: g.airline,
    flightNumber: g.flight,
    bookingClass: g.cls,
    date,
    origin: g.origin,
    destination: g.dest,
    status: g.status,
    seats: Number(g.seats),
    depTime: dep,
    arrTime: arr,
    arrDayOffset: offset,
    arrDate,
    aircraftCode: ac?.[1],
    raw: line.trim(),
  };
  if (g.cs || g.cs2) seg.codeshare = true;
  if (operatedBy) seg.operatedBy = operatedBy;
  if (g.status === "GK") seg.passive = true;
  return { segment: seg };
}

export const tag = (id: GdsId) => id;
