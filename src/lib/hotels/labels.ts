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
  {
    id: "unconfirmed",
    label: "Category to be confirmed",
    help: "No star rating found yet. Ask us and we will confirm it with the hotel.",
  },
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
  "Distances are approximate and from the sources shown. Please confirm with Infinite Journey before booking.";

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
    : `As listed by ${d.sourceName}${day ? `, ${day}` : ""}`;
}
/** Every published distance with its credit. Two sources that differ are both shown; we never pick one. */
export const distancesOf = (h: Pick<PublicHotel, "city" | "published">) =>
  h.published.map((d) => ({ text: distanceText(d, h.city), credit: distanceCredit(d) }));
/** Shown when nobody has given a distance. A shared list names the agency that sends it. */
export const askDistance = (agency: string = OWN_SOURCE) => `Distance: ask ${agency.trim() || "us"}`;
export const STARS_DIFFER = "Star rating differs between sources";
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

/** "Walking · 4 min" when a source gives the time, "Walking · est. 9 min" when it is our estimate; null when unknown. */
export function accessText(h: PublicHotel): string | null {
  const published = publishedWalkMinutes(h);
  if (!h.access) {
    if (h.shuttle?.available) return "Shuttle service";
    return published === undefined ? null : `Walking time ${published} min`;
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

/** "Ajyad, Ajyad Street, Makkah"; a landmark when neither is known; at least the city. */
export function locationText(h: Pick<PublicHotel, "city" | "area" | "street" | "addressNote">): string {
  const place = [h.area, h.street].filter(Boolean);
  return [...new Set([...(place.length ? place : [h.addressNote]), CITY[h.city].name])].filter(Boolean).join(", ");
}
