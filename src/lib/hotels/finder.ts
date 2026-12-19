/** Hotel finder logic: filters <-> URL query, matching, counts and sorting. No React, so it is easy to test. */
import { fold } from "@/lib/directory/search";
import type { DistanceBand, HotelAccess, HotelCategory, PublicHotel } from "@/types/hotel";
import { DETOUR, METERS_PER_MINUTE, metersOf } from "./distance";
import { ACCESS, BANDS, CATEGORIES } from "./labels";

export type HotelSort = "nearest" | "distance" | "name" | "stars";
export type HotelView = "cards" | "table";

/** Empty lists and strings mean "any". */
export interface HotelFilters {
  cat: HotelCategory[];
  band: DistanceBand[];
  access: HotelAccess[];
  /** An area or a street. */
  area: string;
  gate: string;
  photo: boolean;
  q: string;
  sort: HotelSort;
  view: HotelView;
}
export const NO_FILTERS: HotelFilters = {
  cat: [],
  band: [],
  access: [],
  area: "",
  gate: "",
  photo: false,
  q: "",
  sort: "nearest",
  view: "cards",
};

export interface FilterOptions {
  areas: string[];
  streets: string[];
  gates: string[];
}
const unique = (list: (string | undefined)[]) =>
  [...new Set(list.filter((s): s is string => !!s))].sort((a, b) => a.localeCompare(b, "en"));

export function filterOptions(hotels: PublicHotel[]): FilterOptions {
  const areas = unique(hotels.map((h) => h.area));
  return {
    areas,
    streets: unique(hotels.map((h) => h.street)).filter((s) => !areas.includes(s)),
    gates: unique(hotels.map((h) => h.nearestGate)),
  };
}

/** Unknown values (an old or mistyped link) are ignored, so they never hide every hotel without a visible reason. */
export function parseFilters(params: URLSearchParams, options: FilterOptions): HotelFilters {
  const list = <T extends string>(key: string, known: { id: T }[]) => {
    const asked = (params.get(key) ?? "").split(",");
    return known.map((k) => k.id).filter((id) => asked.includes(id));
  };
  const oneOf = (key: string, known: string[]) => known.find((k) => k === params.get(key)) ?? "";
  const sort = params.get("sort");
  return {
    cat: list("cat", CATEGORIES),
    band: list("dist", BANDS),
    access: list("access", ACCESS),
    area: oneOf("area", [...options.areas, ...options.streets]),
    gate: oneOf("gate", options.gates),
    photo: params.get("photo") === "1",
    q: (params.get("q") ?? "").trim().slice(0, 100),
    sort: sort === "distance" || sort === "name" || sort === "stars" ? sort : "nearest",
    view: params.get("view") === "table" ? "table" : "cards",
  };
}

/** "?cat=economy,5-star&access=walking", or "" when nothing is set. */
export function filtersToQuery(f: HotelFilters): string {
  const pairs: [string, string][] = [
    ["cat", f.cat.join(",")],
    ["dist", f.band.join(",")],
    ["access", f.access.join(",")],
    ["area", f.area],
    ["gate", f.gate],
    ["photo", f.photo ? "1" : ""],
    ["q", f.q.trim()],
    ["sort", f.sort === "nearest" ? "" : f.sort],
    ["view", f.view === "cards" ? "" : f.view],
  ];
  // Commas are legal in a query and keep shared links readable.
  const set = pairs.flatMap(([k, v]) => (v ? [`${k}=${encodeURIComponent(v).replace(/%2C/g, ",")}`] : []));
  return set.length ? `?${set.join("&")}` : "";
}

/** Filters other than category, search, sort and view: the number on the phone "Filters" button. */
export const panelFilterCount = (f: HotelFilters) =>
  f.band.length + f.access.length + [f.area, f.gate, f.photo].filter(Boolean).length;
export const isFiltered = (f: HotelFilters) => f.cat.length > 0 || f.q.trim() !== "" || panelFilterCount(f) > 0;

/** Accents, case and punctuation ignored: "al-tawhid" finds "Al Tawhid". */
const searchable = (s: string) =>
  fold(s)
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** "Shuttle service" without more detail may be either kind, so both shuttle filters find it. */
const accessOf = (h: PublicHotel): HotelAccess[] =>
  h.access ? [h.access] : h.shuttle?.available ? ["walking-shuttle", "shuttle-only"] : [];

export function matchesFilters(h: PublicHotel, f: HotelFilters): boolean {
  if (f.cat.length && !f.cat.includes(h.category)) return false;
  if (f.band.length && (!h.distanceBand || !f.band.includes(h.distanceBand))) return false;
  if (f.access.length && !accessOf(h).some((a) => f.access.includes(a))) return false;
  if (f.area && h.area !== f.area && h.street !== f.area) return false;
  if (f.gate && h.nearestGate !== f.gate) return false;
  if (f.photo && !h.image) return false;
  const q = searchable(f.q);
  if (!q) return true;
  const text = searchable([h.name, h.nameAr, h.area, h.street, h.addressNote].filter(Boolean).join(" "));
  return q.split(" ").every((word) => text.includes(word));
}

/**
 * Straight-line metres for ordering only, never shown. Hotels without coordinates are placed by their first
 * published distance, turned into roughly the same measure.
 */
export function sortMeters(h: PublicHotel): number {
  if (h.straightLineMeters !== null) return h.straightLineMeters;
  const d = h.published[0];
  if (!d) return Infinity;
  if (d.unit === "min-walk") return (d.value * METERS_PER_MINUTE) / DETOUR;
  return d.measure === "walking" ? metersOf(d) / DETOUR : metersOf(d);
}

const byName = (a: PublicHotel, b: PublicHotel) => a.name.localeCompare(b.name, "en");
const byNearest = (a: PublicHotel, b: PublicHotel) => {
  const [x, y] = [sortMeters(a), sortMeters(b)];
  return x === y ? byName(a, b) : x < y ? -1 : 1;
};
const COMPARE: Record<HotelSort, (a: PublicHotel, b: PublicHotel) => number> = {
  nearest: byNearest,
  // Hotels with a distance from a source first, each group A–Z.
  distance: (a, b) => Number(!a.published.length) - Number(!b.published.length) || byName(a, b),
  name: byName,
  // Unrated hotels last.
  stars: (a, b) => (b.officialStars ?? 0) - (a.officialStars ?? 0) || byNearest(a, b),
};

export const findHotels = (hotels: PublicHotel[], f: HotelFilters) =>
  hotels.filter((h) => matchesFilters(h, f)).sort(COMPARE[f.sort]);

/** Per category, how many hotels pass every other filter: what ticking that chip would show. */
export function categoryCounts(hotels: PublicHotel[], f: HotelFilters): Record<HotelCategory | "all", number> {
  const rest = hotels.filter((h) => matchesFilters(h, { ...f, cat: [] }));
  const of = (c: HotelCategory) => rest.filter((h) => h.category === c).length;
  return {
    all: rest.length,
    economy: of("economy"),
    "3-star": of("3-star"),
    "4-star": of("4-star"),
    "5-star": of("5-star"),
    unconfirmed: of("unconfirmed"),
  };
}

/** Hotels left out by a walking-time filter only because neither a source nor coordinates give a time. */
export const withoutWalkingTime = (hotels: PublicHotel[], f: HotelFilters) =>
  f.band.length ? hotels.filter((h) => !h.distanceBand && matchesFilters(h, { ...f, band: [] })).length : 0;
