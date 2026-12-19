import type { HotelCity, PublicHotel } from "@/types/hotel";
import publishedHotels from "@/data/hotels.json";

export interface HotelList {
  hotels: PublicHotel[];
  /** Some of these are invented demo rows (local development and tests only). */
  demo: boolean;
}

/**
 * Every published hotel (server only). Outside production the clearly labelled demo rows are added, so the pages can
 * be seen before any real hotel is published. The check below is resolved at build time: a production build contains
 * neither the demo rows nor the code that reads them.
 */
export async function allHotels(): Promise<HotelList> {
  const published = publishedHotels as unknown as PublicHotel[];
  if (process.env.NODE_ENV !== "production") {
    const { demoHotels } = await import("./demo");
    const demo = demoHotels();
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
