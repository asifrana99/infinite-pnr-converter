import type { CorrectableField, ParseResult, RawSegment } from "../../types/pnr";
import { parseTime } from "./shared";

/**
 * A correction the agent made in the UI. Keyed by the segment's source line text so it survives
 * edits to other lines. Values are validated here; invalid values are ignored, never guessed.
 */
export interface SegmentCorrection {
  origin?: string;
  destination?: string;
  /** "HH:MM" 24h */
  depTime?: string;
  arrTime?: string;
  /** Arrival day relative to departure day (-1 … +3). */
  arrDayOffset?: number;
}
export type Corrections = Readonly<Record<string, SegmentCorrection>>;

const AIRPORT_RE = /^[A-Z]{3}$/;
const hhmm = (v: string) => {
  const m = /^(\d{1,2}):?(\d{2})$/.exec(v.trim());
  return m ? parseTime(`${m[1].padStart(2, "0")}${m[2]}`) : null;
};

/** Validation used by the UI before saving a correction. */
export function validateCorrection(c: SegmentCorrection): Partial<Record<CorrectableField, string>> {
  const e: Partial<Record<CorrectableField, string>> = {};
  if (c.origin !== undefined && !AIRPORT_RE.test(c.origin)) e.origin = "Use a 3-letter airport code.";
  if (c.destination !== undefined && !AIRPORT_RE.test(c.destination)) e.destination = "Use a 3-letter airport code.";
  if (c.depTime !== undefined && !hhmm(c.depTime)) e.depTime = "Use 24-hour time, e.g. 09:30.";
  if (c.arrTime !== undefined && !hhmm(c.arrTime)) e.arrTime = "Use 24-hour time, e.g. 21:05.";
  if (c.arrDayOffset !== undefined && (!Number.isInteger(c.arrDayOffset) || c.arrDayOffset < -1 || c.arrDayOffset > 3))
    e.arrDayOffset = "Arrival day must be between -1 and +3.";
  return e;
}

export function applyCorrections(parsed: ParseResult, corrections: Corrections): ParseResult {
  if (!Object.keys(corrections).length) return parsed;
  const segments = parsed.segments.map((s): RawSegment => {
    const c = corrections[s.raw];
    if (!c) return s;
    const out: RawSegment = { ...s, corrected: [] };
    const mark = (f: CorrectableField) => out.corrected!.push(f);
    const o = c.origin?.trim().toUpperCase(),
      d = c.destination?.trim().toUpperCase();
    if (o && AIRPORT_RE.test(o) && o !== s.origin) {
      out.origin = o;
      mark("origin");
    }
    if (d && AIRPORT_RE.test(d) && d !== s.destination) {
      out.destination = d;
      mark("destination");
    }
    const dt = c.depTime ? hhmm(c.depTime) : null,
      at = c.arrTime ? hhmm(c.arrTime) : null;
    if (dt) {
      out.depTime = dt;
      mark("depTime");
    }
    if (at) {
      out.arrTime = at;
      mark("arrTime");
    }
    if (
      c.arrDayOffset !== undefined &&
      Number.isInteger(c.arrDayOffset) &&
      c.arrDayOffset >= -1 &&
      c.arrDayOffset <= 3
    ) {
      out.arrDayOffset = c.arrDayOffset;
      out.arrDate = undefined;
      mark("arrDayOffset");
    }
    return out;
  });
  return { ...parsed, segments };
}
