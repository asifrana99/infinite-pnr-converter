import type { HotelCity } from "../../types/hotel";

/**
 * Points our calculated distances are measured to. Checked against OpenStreetMap on 17 Dec 2026
 * (© OpenStreetMap contributors, ODbL). Both are centres, so a hotel facing the mosque still calculates as a few
 * hundred metres: sources usually measure to the nearest gate or the mosque's edge.
 */
export const REFERENCE: Record<HotelCity, { name: string; lat: number; lon: number; osm: string }> = {
  // Centre of the Kaaba.
  makkah: { name: "Masjid al-Haram", lat: 21.4225, lon: 39.8262, osm: "way/103914569" },
  // Centre of the mosque building. (24.4672, 39.6111, often quoted, is just outside its south wall.)
  madinah: { name: "Masjid an-Nabawi", lat: 24.46868, lon: 39.61116, osm: "way/461699097" },
};

/** Coordinates further than this from the mosque are taken as a typing mistake (e.g. lat and lon swapped). */
export const MAX_KM_FROM_MOSQUE = 30;

/** The source name of distances that come from our own hotel list. */
export const OWN_SOURCE = "Infinite Journey";
