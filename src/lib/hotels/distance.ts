import type { DistanceBand, Hotel, HotelCalculated, PublishedDistance } from "../../types/hotel";
import { REFERENCE } from "./reference";

const EARTH_RADIUS_M = 6_371_000;
const rad = (deg: number) => (deg * Math.PI) / 180;
/** Streets are longer than a straight line. */
export const DETOUR = 1.3;
/** Deliberately slow pace, for crowds. */
export const METERS_PER_MINUTE = 60;

interface Point {
  lat: number;
  lon: number;
}

/** Great-circle distance in metres. */
export function haversineMeters(a: Point, b: Point): number {
  const dLat = rad(b.lat - a.lat),
    dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

export const estimateWalkMinutes = (straightLineMeters: number) =>
  Math.ceil((straightLineMeters * DETOUR) / METERS_PER_MINUTE);

/** Under 5, 5 to under 10, 10 to under 15, 15 and over. */
export function bandForMinutes(minutes: number): DistanceBand {
  if (minutes < 5) return "under-5";
  if (minutes < 10) return "5-10";
  if (minutes < 15) return "10-15";
  return "15-plus";
}

/** Walking time stated by a source: the hotel's own field first, then an "x min walk" distance. */
export const publishedWalkMinutes = (h: Pick<Hotel, "walkMinutesPublished" | "published">): number | undefined =>
  h.walkMinutesPublished ?? h.published.find((d) => d.unit === "min-walk")?.value;

export function straightLineMeters(h: Pick<Hotel, "city" | "lat" | "lon">): number | null {
  if (h.lat === undefined || h.lon === undefined) return null;
  return Math.round(haversineMeters({ lat: h.lat, lon: h.lon }, REFERENCE[h.city]));
}

export function calculate(h: Hotel): HotelCalculated {
  const straight = straightLineMeters(h);
  const published = publishedWalkMinutes(h);
  const estimate = straight === null ? null : estimateWalkMinutes(straight);
  const minutes = published ?? estimate;
  return {
    straightLineMeters: straight,
    estWalkMinutes: published === undefined ? estimate : null,
    distanceBand: h.access === "shuttle-only" ? "15-plus" : minutes === null ? null : bandForMinutes(minutes),
  };
}

/** Metres of a published "m" or "km" distance; the middle of a range. For comparing and sorting, never shown. */
export const metersOf = (d: PublishedDistance) =>
  ((d.value + (d.valueMax ?? d.value)) / 2) * (d.unit === "km" ? 1000 : 1);

/** How far a published distance is from the calculated one (0.4 = 40%), comparing like with like. */
export function publishedVsCalculated(d: PublishedDistance, straight: number): number {
  if (d.unit === "min-walk") {
    const est = estimateWalkMinutes(straight);
    return est === 0 ? 0 : Math.abs(d.value - est) / est;
  }
  const expected = d.measure === "walking" ? straight * DETOUR : straight;
  return expected === 0 ? 0 : Math.abs(metersOf(d) - expected) / expected;
}

/** How many times larger one published distance is than another (1 = equal). */
export function publishedRatio(a: PublishedDistance, b: PublishedDistance): number {
  const walked = (d: PublishedDistance) =>
    d.unit === "min-walk" ? d.value * METERS_PER_MINUTE : metersOf(d) * (d.measure === "straight-line" ? DETOUR : 1);
  const [x, y] = [walked(a), walked(b)];
  return Math.max(x, y) / Math.min(x, y);
}
