import fs from "node:fs";
import path from "node:path";
import type { PublicHotel } from "@/types/hotel";
import { buildHotels } from "../../../scripts/lib/hotels";

/** Stands in for a photo, so nothing extra has to be put in public/. */
const DEMO_IMAGE = {
  file: "/brand/infinite-journey-logo.png",
  thumb: "/brand/infinite-journey-logo.png",
  alt: "Demo picture (not a hotel photo)",
  credit: "Infinite Journey (demo)",
  licence: "Demo licence",
  sourceUrl: "https://example.com/demo-photo",
};

/** Invented hotels from tests/fixtures. Never imported by a production build (see data.ts). */
export function demoHotels(): PublicHotel[] {
  const csv = fs.readFileSync(path.join(process.cwd(), "tests/fixtures/hotels/demo-hotels.csv"), "utf8");
  return buildHotels(csv, {
    today: "2026-12-17",
    allowDemo: true,
    images: { "demo-four-madinah": DEMO_IMAGE },
  }).hotels;
}
