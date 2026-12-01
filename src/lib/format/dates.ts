const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const parts = (iso: string) => iso.split("-").map(Number) as [number, number, number];

/** "2027-10-12" -> "Tue 12 Oct 2027" (calendar maths in UTC, no local-time drift). */
export function formatDate(iso: string): string {
  const [y, m, d] = parts(iso);
  return `${DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${d} ${MONTHS[m - 1]} ${y}`;
}
/** "2027-10-12" -> "12 Oct 2027" */
export function formatShortDate(iso: string): string {
  const [y, m, d] = parts(iso);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
/** "09:05" -> "09:05", or "9:05 AM" with the 12-hour option. */
export function formatTime(hhmm: string, twelveHour: boolean): string {
  if (!twelveHour) return hhmm;
  const [h, m] = hhmm.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}
/** Whole days from one ISO date to another. */
export function dayDiff(fromIso: string, toIso: string): number {
  const [a, b] = [parts(fromIso), parts(toIso)];
  return Math.round((Date.UTC(b[0], b[1] - 1, b[2]) - Date.UTC(a[0], a[1] - 1, a[2])) / 86_400_000);
}
/** UTC offset label for a zone at an instant, e.g. "GMT+5"; "" when unavailable. */
export function tzLabel(zone: string, utcIso: string): string {
  try {
    const p = new Intl.DateTimeFormat("en-GB", { timeZone: zone, timeZoneName: "shortOffset" }).formatToParts(
      new Date(utcIso),
    );
    return p.find((x) => x.type === "timeZoneName")?.value ?? "";
  } catch {
    return "";
  }
}
/** Layover/stopover length: "4h 20m", or "3 days 2h" from 24 hours up. */
export function formatLongDuration(min: number): string {
  if (min < 24 * 60) {
    const h = Math.floor(min / 60),
      m = min % 60;
    return h ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
  }
  const d = Math.floor(min / 1440),
    h = Math.floor((min % 1440) / 60);
  return `${d} day${d === 1 ? "" : "s"}${h ? ` ${h}h` : ""}`;
}
