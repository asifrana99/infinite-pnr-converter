import type { Connection, Itinerary, ItinerarySegment } from "../../types/itinerary";
import { CABIN_LABELS } from "../pnr/classes";
import type { StatusFamily } from "../pnr/statuses";
import type { DisplayOptions, LayoutId } from "../display/options";
import { dayDiff, formatDate, formatLongDuration, formatTime, tzLabel } from "./dates";
import { formatDuration } from "../aviation/timezones";

/** Common IATA meal codes; unknown codes are shown as printed. */
const MEAL_NAMES: Record<string, string> = {
  M: "meal",
  B: "breakfast",
  L: "lunch",
  D: "dinner",
  S: "snack",
  R: "refreshment",
  K: "continental breakfast",
  H: "hot meal",
  F: "food for purchase",
  G: "food and drink for purchase",
};

export const STATUS_FAMILY_LABEL: Record<StatusFamily, string> = {
  confirmed: "Confirmed",
  reconfirmed: "Confirmed",
  waitlisted: "Waitlisted",
  cancelled: "Cancelled",
  passive: "Passive",
  unknown: "Status",
};

/** Everything a layout can show for one flight, already formatted per the display options. */
export interface SegmentParts {
  /** "Emirates EK 621", or "EK 621" when names are off or unknown. */
  airlineFlight: string;
  airlineName?: string;
  flight: string;
  date: string;
  fromCode: string;
  toCode: string;
  fromCity?: string;
  toCity?: string;
  /** "Lahore (LHE)", or "LHE" when the airport is unknown. */
  from: string;
  to: string;
  dep: string;
  arr: string;
  /** Arrival day offset vs departure day (e.g. 1 for next day). */
  plusDays: number;
  /** "+1", "-1" or "" */
  plus: string;
  arrDate?: string;
  arrivalAssumed: boolean;
  duration?: string;
  cabin?: string;
  status?: string;
  /** Operated by, aircraft, baggage, terminals, passive/codeshare notes (only when shown and parsed). */
  extras: string[];
}

export function segmentParts(s: ItinerarySegment, o: DisplayOptions): SegmentParts {
  const flight = `${s.airlineCode} ${s.flightNumber}`;
  const airlineName = o.airlineName ? s.airlineName : undefined;
  const fromCity = s.originAirport?.city,
    toCity = s.destinationAirport?.city;
  const withTz = (t: string, zone?: string, utc?: string) => {
    const label = o.timeZone && zone && utc ? tzLabel(zone, utc) : "";
    return label ? `${t} ${label}` : t;
  };
  const plusDays = s.arrivalDate ? dayDiff(s.departureDate, s.arrivalDate) : 0;
  let cabin: string | undefined;
  if (o.cabin !== "off" && s.bookingClass)
    cabin = o.cabin === "cabin" && s.cabin ? `${CABIN_LABELS[s.cabin]} (${s.bookingClass})` : `Class ${s.bookingClass}`;
  const extras: string[] = [];
  if (s.passive) extras.push("Passive segment, not a live booking");
  if (o.operatedBy && s.operatedBy) extras.push(`Operated by ${s.operatedBy}`);
  else if (o.operatedBy && s.codeshare) extras.push("Codeshare flight");
  if (o.aircraft && s.aircraftCode) extras.push(`Aircraft ${s.aircraftCode}`);
  if (o.baggage && s.baggage) extras.push(`Baggage ${s.baggage}`);
  if (s.meal) extras.push(`Meal ${MEAL_NAMES[s.meal] ?? s.meal}`);
  if (s.departureTerminal || s.arrivalTerminal)
    extras.push(
      [
        s.departureTerminal && `Departs terminal ${s.departureTerminal}`,
        s.arrivalTerminal && `arrives terminal ${s.arrivalTerminal}`,
      ]
        .filter(Boolean)
        .join(", "),
    );
  return {
    airlineFlight: airlineName ? `${airlineName} ${flight}` : flight,
    airlineName,
    flight,
    date: formatDate(s.departureDate),
    fromCode: s.origin,
    toCode: s.destination,
    fromCity,
    toCity,
    from: fromCity ? `${fromCity} (${s.origin})` : s.origin,
    to: toCity ? `${toCity} (${s.destination})` : s.destination,
    dep: withTz(formatTime(s.departureTime, o.clock12h), s.originAirport?.timeZone, s.departureUtc),
    arr: withTz(formatTime(s.arrivalTime, o.clock12h), s.destinationAirport?.timeZone, s.arrivalUtc),
    plusDays,
    plus: plusDays > 0 ? `+${plusDays}` : plusDays < 0 ? `${plusDays}` : "",
    arrDate: s.arrivalDate && plusDays !== 0 ? formatDate(s.arrivalDate) : undefined,
    arrivalAssumed: s.arrivalDateUncertain,
    duration: o.duration && s.durationMinutes !== undefined ? formatDuration(s.durationMinutes) : undefined,
    cabin,
    status: o.status ? `${STATUS_FAMILY_LABEL[s.statusFamily]} (${s.status})` : undefined,
    extras,
  };
}

const join = (...xs: (string | undefined | false)[]) => xs.filter(Boolean).join(" · ");
const arrival = (p: SegmentParts) =>
  `${p.arr}${p.plus ? ` ${p.plus}` : ""}${p.arrivalAssumed ? " (arrival date assumed)" : ""}`;

/**
 * The lines of one segment for a line layout. `inlineStatus: false` drops the status
 * (the formatted view shows it as a coloured badge instead).
 */
export function segmentLines(
  p: SegmentParts,
  layout: Exclude<LayoutId, "table">,
  opts: { inlineStatus?: boolean } = {},
): string[] {
  const status = opts.inlineStatus === false ? undefined : p.status;
  const route = `${p.from} ${p.dep} → ${p.to} ${arrival(p)}`;
  let lines: string[];
  switch (layout) {
    case "two-lines":
      lines = [join(p.airlineFlight, p.date, p.cabin, status), join(route, p.duration)];
      break;
    case "two-lines-reordered":
      lines = [join(p.date, route), join(p.airlineFlight, p.duration, p.cabin, status)];
      break;
    case "three-lines":
      lines = [
        join(p.airlineFlight, p.date, p.cabin, status),
        `Depart: ${p.from} ${p.dep}`,
        join(`Arrive: ${p.to} ${arrival(p)}${p.arrDate ? ` (${p.arrDate})` : ""}`, p.duration),
      ];
      break;
    case "three-lines-reordered":
      lines = [
        join(p.date, `${p.fromCity ?? p.fromCode} → ${p.toCity ?? p.toCode}`),
        join(`${p.fromCode} ${p.dep} → ${p.toCode} ${arrival(p)}`, p.duration),
        join(p.airlineFlight, p.cabin, status),
      ];
      break;
  }
  if (p.extras.length) lines.push(p.extras.join(" · "));
  return lines;
}

export interface ConnectionText {
  text: string;
  tone: "normal" | "warning";
}

/** One-line description of the gap between two flights; null when hidden by the options. */
export function connectionText(c: Connection, it: Itinerary, o: DisplayOptions): ConnectionText | null {
  const a = it.segments[c.fromIndex],
    b = it.segments[c.toIndex];
  const city = a.destinationAirport?.city ?? c.airportCode;
  if (c.kind === "airport-change") {
    const surface = c.surfaceSegment ? " (surface travel, not a flight)" : "";
    return {
      text: `Change of airport: arrive ${a.destination}, next flight departs ${b.origin}${surface}`,
      tone: "warning",
    };
  }
  if (c.kind === "impossible")
    return { text: `Check times in ${city}: the next flight departs before this one arrives`, tone: "warning" };
  if (!o.transitTime) return null;
  if (c.kind === "unknown") return { text: `Connection in ${city}: time not available`, tone: "normal" };
  const label = c.kind === "stopover" ? "Stopover" : "Connection";
  const notes = [c.overnight && "overnight", c.minutes !== undefined && c.minutes < 45 && "short connection"].filter(
    Boolean,
  );
  return {
    text: `${label} in ${city}: ${formatLongDuration(c.minutes ?? 0)}${notes.length ? ` · ${notes.join(" · ")}` : ""}`,
    tone: c.minutes !== undefined && c.minutes < 45 ? "warning" : "normal",
  };
}
