import type {
  DistanceBand,
  HotelAccess,
  HotelCategory,
  HotelCity,
  PublicHotel,
  PublishedDistance,
} from "@/types/hotel";
import { publishedWalkMinutes } from "./distance";
import { OWN_SOURCE } from "./reference";

/** `centre` is what REFERENCE in reference.ts points at. */
export const CITY: Record<HotelCity, { name: string; mosque: string; path: string; centre: string }> = {
  makkah: { name: "Makkah", mosque: "Masjid al-Haram", path: "/hotels/makkah", centre: "the Kaaba" },
  madinah: { name: "Madinah", mosque: "Masjid an-Nabawi", path: "/hotels/madinah", centre: "the mosque centre" },
};

export const CATEGORIES: { id: HotelCategory; label: string; help: string }[] = [
  { id: "economy", label: "Economy", help: "1 and 2 star hotels, plus unrated budget hotels chosen by our staff." },
  { id: "3-star", label: "3 Star", help: "3 star hotels, as listed by us, the hotel, a supplier or a public listing." },
  { id: "4-star", label: "4 Star", help: "4 star hotels, as listed by us, the hotel, a supplier or a public listing." },
  { id: "5-star", label: "5 Star", help: "5 star hotels, as listed by us, the hotel, a supplier or a public listing." },
];
export const BANDS: { id: DistanceBand; label: string }[] = [
  { id: "under-5", label: "Under 5 min" },
  { id: "5-10", label: "5–10 min" },
  { id: "10-15", label: "10–15 min" },
  { id: "15-plus", label: "15+ min / shuttle" },
];
export const ACCESS: { id: HotelAccess; label: string }[] = [
  { id: "walking", label: "Walking" },
  { id: "walking-shuttle", label: "Walking + shuttle" },
  { id: "shuttle-only", label: "Shuttle only" },
];
const labelOf = <T extends string>(list: { id: T; label: string }[], id: T) => list.find((x) => x.id === id)!.label;
export const categoryLabel = (c: HotelCategory) => labelOf(CATEGORIES, c);

export const DISCLAIMER =
  "Distances and ratings are indicative and come from the sources shown. Confirm details with the hotel or your package before booking.";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-12-07" -> "7 Dec 2026" */
export const fullDate = (day: string) =>
  `${Number(day.slice(8, 10))} ${MONTHS[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)}`;

const UNIT = { m: " m", km: " km", "min-walk": " min walk" } as const;
const MEASURE = { walking: " walking distance", "straight-line": " straight-line", unspecified: "" } as const;

/** Exactly what the source says: "250 m from Masjid al-Haram", "4 min walk from King Abdul Aziz Gate". */
export function distanceText(d: PublishedDistance, city: HotelCity): string {
  const to = d.from === "gate" ? (d.gateName ?? `a gate of ${CITY[city].mosque}`) : CITY[city].mosque;
  const value = d.valueMax === undefined ? d.value : `${d.value}–${d.valueMax}`;
  return `${value}${UNIT[d.unit]}${d.unit === "min-walk" ? "" : MEASURE[d.measure]} from ${to}`;
}
/** The credit every published distance carries. */
export function distanceCredit(d: PublishedDistance): string {
  const day = d.retrievedAt && fullDate(d.retrievedAt);
  return d.sourceName === OWN_SOURCE
    ? `Distance as provided by ${OWN_SOURCE}${day ? `, ${day}` : ""}`
    : `Distance as published by ${d.sourceName}${day ? `, retrieved ${day}` : ""}`;
}
/** The distance shown first, with its credit; says so when nobody has given one. */
export function mainDistance(h: Pick<PublicHotel, "city" | "published">): { text: string; credit: string | null } {
  const [d] = h.published;
  return d
    ? { text: distanceText(d, h.city), credit: distanceCredit(d) }
    : { text: "Distance not listed", credit: null };
}
/** How the source measured it, as far as the source says. */
export function measureText(d: PublishedDistance): string {
  if (d.unit === "min-walk") return "Walking time";
  return { walking: "Walking distance", "straight-line": "Straight-line", unspecified: "Not stated by the source" }[
    d.measure
  ];
}

/** Our own measurement. Always says it is calculated, straight-line, and what it is measured to. */
export function calculatedText(h: Pick<PublicHotel, "city" | "straightLineMeters">): string | null {
  const m = h.straightLineMeters;
  if (m === null) return null;
  const km = m < 50 ? "Under 0.1" : `≈ ${(m / 1000).toFixed(1)}`;
  return `${km} km straight-line to ${CITY[h.city].centre} (calculated)`;
}

/** "Walking · 4 min" when a source gives the time, "Walking · est. 9 min" when it is our estimate. */
export function accessText(h: PublicHotel): string {
  const published = publishedWalkMinutes(h);
  if (!h.access) {
    if (h.shuttle?.available) return "Shuttle service";
    return published === undefined ? "Access not listed" : `Walking time ${published} min`;
  }
  const label = labelOf(ACCESS, h.access);
  if (h.access === "shuttle-only") return label;
  if (published !== undefined) return `${label} · ${published} min`;
  return h.estWalkMinutes === null ? label : `${label} · est. ${h.estWalkMinutes} min`;
}

/** "Every 30 minutes, free", or null when no source gives any detail. */
export function shuttleText(h: Pick<PublicHotel, "shuttle">): string | null {
  const s = h.shuttle;
  if (!s?.available) return null;
  const parts = [s.frequency, s.hours, s.free === undefined ? undefined : s.free ? "free" : "paid", s.note];
  return parts.filter(Boolean).join(", ") || null;
}

export const locationText = (h: Pick<PublicHotel, "area" | "street">) =>
  h.street && h.street !== h.area ? `${h.area}, ${h.street}` : h.area;
