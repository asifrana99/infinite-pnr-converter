import type { Connection, Itinerary, ItinerarySegment } from "../../types/itinerary";
import type { ParseIssue, ParseResult } from "../../types/pnr";
import { findAirline } from "../aviation/airlines";
import { findAirport } from "../aviation/airports";
import { isValidZone, localToUtc, pad, utcToLocal } from "../aviation/timezones";
import { typicalCabin } from "./classes";
import { statusInfo } from "./statuses";

const dateMs = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d);
const validDate = (y: number, m: number, d: number) => {
  const t = new Date(dateMs(y, m, d));
  return t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
};
const iso = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;
const MIN = 60_000;

/** GDS lines carry no year: first date that is already past rolls to next year; later dates never go backwards. */
export function buildItinerary(parsed: ParseResult, opts: { now?: Date } = {}): Itinerary {
  const now = opts.now ?? new Date();
  const today = dateMs(now.getUTCFullYear(), now.getUTCMonth() + 1, now.getUTCDate());
  const errors: ParseIssue[] = [...parsed.errors],
    warnings: ParseIssue[] = [...parsed.warnings];
  const segments: ItinerarySegment[] = [];
  const afterSurface = new Set<number>();
  let prevMs: number | null = null,
    prevYear = now.getUTCFullYear();

  for (const s of parsed.segments) {
    let year = prevYear,
      ok = false;
    for (let tries = 0; tries < 5 && !ok; tries++, year++) {
      if (!validDate(year, s.date.month, s.date.day)) continue;
      const t = dateMs(year, s.date.month, s.date.day);
      if (t < (prevMs ?? today)) continue;
      ok = true;
      prevMs = t;
      prevYear = year;
      break;
    }
    if (!ok) {
      errors.push({
        code: "INVALID_DATE",
        line: s.lineNumber,
        message: `Line ${s.lineNumber}: ${s.date.day}/${s.date.month} is not a valid date.`,
      });
      continue;
    }

    const oa = findAirport(s.origin),
      da = findAirport(s.destination),
      al = findAirline(s.airlineCode);
    const notes: string[] = [];
    if (!al)
      warnings.push({
        code: "UNKNOWN_AIRLINE",
        line: s.lineNumber,
        message: `Airline code ${s.airlineCode} is not in the airline dataset.`,
      });
    for (const [a, c] of [
      [oa, s.origin],
      [da, s.destination],
    ] as const)
      if (!a)
        warnings.push({
          code: "UNKNOWN_AIRPORT",
          line: s.lineNumber,
          message: `Airport ${c} is not in the airport dataset; duration cannot be calculated.`,
        });
    if (s.passive) notes.push("Passive segment (GK): recorded for reference, not a live airline booking.");

    const seg: ItinerarySegment = {
      index: segments.length,
      airlineCode: s.airlineCode,
      airlineName: al?.name,
      flightNumber: s.flightNumber,
      bookingClass: s.bookingClass,
      cabin: typicalCabin(s.bookingClass),
      status: s.status,
      statusFamily: statusInfo(s.status).family,
      seats: s.seats,
      origin: s.origin,
      destination: s.destination,
      originAirport: oa,
      destinationAirport: da,
      departureDate: iso(year, s.date.month, s.date.day),
      departureTime: `${pad(s.depTime.hour)}:${pad(s.depTime.minute)}`,
      arrivalTime: `${pad(s.arrTime.hour)}:${pad(s.arrTime.minute)}`,
      arrivalDateSource: "same-day",
      arrivalDateUncertain: false,
      aircraftCode: s.aircraftCode,
      codeshare: s.codeshare ?? false,
      operatedBy: s.operatedBy,
      passive: s.passive ?? false,
      departureTerminal: s.departureTerminal,
      arrivalTerminal: s.arrivalTerminal,
      baggage: s.baggage,
      meal: s.meal,
      corrected: s.corrected ?? [],
      sourceKey: s.raw,
      notes,
    };
    if (s.afterSurface) afterSurface.add(seg.index);

    // Arrival date: explicit offset/date from the PNR wins; otherwise assume same day and roll forward only if the result is impossible.
    let offset: number | undefined = s.arrDayOffset;
    if (offset === undefined && s.arrDate) {
      const ay =
        s.arrDate.month < s.date.month || (s.arrDate.month === s.date.month && s.arrDate.day < s.date.day)
          ? year + 1
          : year;
      offset = Math.round(
        (dateMs(ay, s.arrDate.month, s.arrDate.day) - dateMs(year, s.date.month, s.date.day)) / 86_400_000,
      );
    }
    // A zone this browser's Intl data does not know is treated like an unknown airport (no crash).
    if (oa && da && isValidZone(oa.timeZone) && isValidZone(da.timeZone)) {
      const dep = localToUtc(year, s.date.month, s.date.day, s.depTime.hour, s.depTime.minute, oa.timeZone);
      const arrAt = (off: number) => {
        const d = new Date(dateMs(year, s.date.month, s.date.day) + off * 86_400_000);
        return {
          d,
          r: localToUtc(
            d.getUTCFullYear(),
            d.getUTCMonth() + 1,
            d.getUTCDate(),
            s.arrTime.hour,
            s.arrTime.minute,
            da.timeZone,
          ),
        };
      };
      let chosen = offset ?? 0;
      if (offset !== undefined) seg.arrivalDateSource = "explicit";
      else {
        while (chosen < 3 && arrAt(chosen).r.ms - dep.ms <= 0) chosen++;
        if (chosen > 0) {
          seg.arrivalDateSource = "rolled-forward";
          seg.arrivalDateUncertain = true;
          warnings.push({
            code: "ARRIVAL_DATE_ASSUMED",
            line: s.lineNumber,
            message: `Segment ${seg.index + 1}: the PNR gives no arrival date; assumed +${chosen} day(s). Please verify.`,
          });
        }
      }
      const { d, r } = arrAt(chosen);
      const mins = Math.round((r.ms - dep.ms) / MIN);
      seg.arrivalDate = iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
      seg.departureUtc = new Date(dep.ms).toISOString();
      seg.arrivalUtc = new Date(r.ms).toISOString();
      if (!dep.exists || !r.exists) notes.push("A listed time falls in a daylight-saving gap; verify it.");
      if (mins > 0 && mins <= 24 * 60 * 2) seg.durationMinutes = mins;
      if (mins <= 0 || mins > 24 * 60)
        warnings.push({
          code: "SUSPICIOUS_DURATION",
          line: s.lineNumber,
          message: `Segment ${seg.index + 1}: calculated duration of ${mins} min looks wrong; check dates and times.`,
        });
    } else {
      warnings.push({
        code: "DURATION_UNAVAILABLE",
        line: s.lineNumber,
        message: `Segment ${seg.index + 1}: duration unavailable (unknown airport time zone).`,
      });
      if (offset !== undefined) {
        const d = new Date(dateMs(year, s.date.month, s.date.day) + offset * 86_400_000);
        seg.arrivalDate = iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
        seg.arrivalDateSource = "explicit";
      }
    }
    segments.push(seg);
  }
  return {
    gds: parsed.gds,
    passengers: parsed.passengers,
    passengerDetails: parsed.passengerDetails,
    tickets: parsed.tickets ?? [],
    recordLocator: parsed.recordLocator,
    baggage: parsed.baggage,
    segments,
    connections: buildConnections(segments, afterSurface),
    errors,
    warnings,
    notes: parsed.notes,
  };
}

/** `afterSurface` holds indexes of segments that an ARNK line preceded. */
export function buildConnections(
  segs: ItinerarySegment[],
  afterSurface: ReadonlySet<number> = new Set(),
): Connection[] {
  const out: Connection[] = [];
  for (let i = 0; i + 1 < segs.length; i++) {
    const a = segs[i],
      b = segs[i + 1],
      notes: string[] = [];
    const surfaceSegment = afterSurface.has(i + 1);
    if (surfaceSegment) notes.push("Surface segment (ARNK): the traveller makes their own way between these flights.");
    const base = {
      fromIndex: i,
      toIndex: i + 1,
      airportCode: a.destination,
      airportName: a.destinationAirport?.name,
      overnight: false,
      surfaceSegment,
      terminalChange: "unknown" as const,
      notes,
    };
    if (a.destination !== b.origin) {
      notes.push(`Arrives ${a.destination}, next flight departs from ${b.origin}.`);
      out.push({ ...base, kind: "airport-change" });
      continue;
    }
    if (!a.arrivalUtc || !b.departureUtc) {
      out.push({ ...base, kind: "unknown" });
      continue;
    }
    const minutes = Math.round((Date.parse(b.departureUtc) - Date.parse(a.arrivalUtc)) / MIN);
    const tz = a.destinationAirport!.timeZone;
    const l1 = utcToLocal(Date.parse(a.arrivalUtc), tz),
      l2 = utcToLocal(Date.parse(b.departureUtc), tz);
    const overnight = minutes > 0 && (l1.day !== l2.day || l1.month !== l2.month);
    let kind: Connection["kind"] = "connection";
    if (minutes <= 0) {
      kind = "impossible";
      notes.push("Next flight departs before this one arrives.");
    } else if (minutes > 24 * 60) {
      kind = "stopover";
      notes.push("Longer than 24 hours: treated as a stopover.");
    } else if (minutes < 45) notes.push("Very short connection; minimum connection time is not checked.");
    out.push({ ...base, minutes: minutes > 0 ? minutes : undefined, kind, overnight });
  }
  return out;
}
