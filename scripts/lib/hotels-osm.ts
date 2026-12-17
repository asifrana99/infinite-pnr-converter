/** OpenStreetMap hotels -> a review list for staff. Nothing here is ever published automatically. */
import type { HotelCity } from "../../src/types/hotel";
import { haversineMeters } from "../../src/lib/hotels/distance";
import { REFERENCE } from "../../src/lib/hotels/reference";

/** south, west, north, east */
export const BBOX: Record<HotelCity, readonly [number, number, number, number]> = {
  makkah: [21.33, 39.74, 21.5, 39.96],
  madinah: [24.38, 39.5, 24.56, 39.72],
};
export const overpassQuery = (city: HotelCity) =>
  `[out:json][timeout:25][maxsize:33554432];nwr["tourism"="hotel"](${BBOX[city].join(",")});out center tags;`;

export interface OsmElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}
export const CANDIDATE_COLUMNS = [
  "publish",
  "city",
  "name",
  "name_ar",
  "lat",
  "lon",
  "straight_line_m",
  "osm_stars_unverified",
  "website",
  "street",
  "osm_id",
  "osm_url",
] as const;
type Candidate = Record<(typeof CANDIDATE_COLUMNS)[number], string | number | undefined>;

/** Nearest first. Places without a name are counted, not listed. */
export function toCandidates(elements: OsmElement[], city: HotelCity): { rows: Candidate[]; unnamed: number } {
  const rows: Candidate[] = [];
  let unnamed = 0;
  for (const e of elements) {
    const t = e.tags ?? {};
    const at = e.center ?? (e.lat !== undefined && e.lon !== undefined ? { lat: e.lat, lon: e.lon } : undefined);
    const name = t["name:en"] || t.name || t["name:ar"];
    if (!name || !at) {
      unnamed++;
      continue;
    }
    rows.push({
      publish: "FALSE",
      city,
      name,
      name_ar: t["name:ar"] || (/\p{Script=Arabic}/u.test(t.name ?? "") ? t.name : undefined),
      lat: Number(at.lat.toFixed(6)),
      lon: Number(at.lon.toFixed(6)),
      straight_line_m: Math.round(haversineMeters(at, REFERENCE[city])),
      osm_stars_unverified: t.stars,
      website: t.website || t["contact:website"],
      street: t["addr:street"],
      osm_id: `${e.type}/${e.id}`,
      osm_url: `https://www.openstreetmap.org/${e.type}/${e.id}`,
    });
  }
  return { rows: rows.sort((a, b) => Number(a.straight_line_m) - Number(b.straight_line_m)), unnamed };
}
