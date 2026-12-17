import type { HotelCity, PublicHotel } from "@/types/hotel";
import publishedHotels from "@/data/hotels.json";
import { HOTEL_VERIFIER_NAME } from "./config";

export interface HotelList {
  hotels: PublicHotel[];
  /** Some of these are invented demo rows (local development and tests only). */
  demo: boolean;
}

/** The verifier's name comes from config.ts; without one, nothing is presented as verified. */
export function withVerifier(h: PublicHotel, name: string): PublicHotel {
  const { verifiedBy, verifiedAt, ...rest } = h;
  return verifiedBy && verifiedAt && name.trim() ? { ...rest, verifiedBy: name.trim(), verifiedAt } : rest;
}

/**
 * Every published hotel (server only). Outside production the clearly labelled demo rows are added, so the pages can
 * be seen before any real hotel is published. The check below is resolved at build time: a production build contains
 * neither the demo rows nor the code that reads them.
 */
export async function allHotels(): Promise<HotelList> {
  const published = (publishedHotels as unknown as PublicHotel[]).map((h) => withVerifier(h, HOTEL_VERIFIER_NAME));
  if (process.env.NODE_ENV !== "production") {
    const { demoHotels } = await import("./demo");
    const demo = demoHotels().map((h) => withVerifier(h, "Demo Verifier (invented)"));
    // Browser tests need a fixed list, whatever has been published since.
    return { hotels: process.env.HOTELS_DEMO_ONLY ? demo : [...demo, ...published], demo: true };
  }
  return { hotels: published, demo: false };
}

export async function hotelsIn(city: HotelCity): Promise<HotelList> {
  const { hotels, demo } = await allHotels();
  return { hotels: hotels.filter((h) => h.city === city), demo };
}

export const findHotel = async (slug: string) => (await allHotels()).hotels.find((h) => h.slug === slug);
