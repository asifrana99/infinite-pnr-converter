// Dependency-free IANA time-zone maths via Intl (DST-aware). Instants are UTC milliseconds.
const cache = new Map<string, Intl.DateTimeFormat>();
function fmt(zone: string) {
  let f = cache.get(zone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    cache.set(zone, f);
  }
  return f;
}
export function isValidZone(zone: string) {
  try {
    fmt(zone);
    return true;
  } catch {
    return false;
  }
}

export interface LocalParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}
export function utcToLocal(ms: number, zone: string): LocalParts {
  const p = fmt(zone).formatToParts(new Date(ms));
  const g = (t: string) => Number(p.find((x) => x.type === t)!.value);
  return { year: g("year"), month: g("month"), day: g("day"), hour: g("hour") % 24, minute: g("minute") };
}
function offsetMs(ms: number, zone: string) {
  const p = fmt(zone).formatToParts(new Date(ms));
  const g = (t: string) => Number(p.find((x) => x.type === t)!.value);
  return (
    Date.UTC(g("year"), g("month") - 1, g("day"), g("hour") % 24, g("minute"), g("second")) -
    Math.floor(ms / 1000) * 1000
  );
}
/** Airport wall-clock time -> absolute instant. `exists` is false inside a DST gap. */
export function localToUtc(y: number, mo: number, d: number, h: number, mi: number, zone: string) {
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  const off1 = offsetMs(guess, zone);
  let ms = guess - off1;
  const off2 = offsetMs(ms, zone);
  if (off2 !== off1) ms = guess - off2;
  const back = utcToLocal(ms, zone);
  return { ms, exists: back.day === d && back.hour === h && back.minute === mi };
}
export function formatDuration(min: number) {
  const h = Math.floor(min / 60),
    m = min % 60;
  return h ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
}
export const pad = (n: number) => String(n).padStart(2, "0");
