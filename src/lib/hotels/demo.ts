import fs from "node:fs";
import path from "node:path";
import type { PublicHotel } from "@/types/hotel";
import { buildHotels } from "../../../scripts/lib/hotels";

/** Invented hotels from tests/fixtures. Never imported by a production build (see data.ts). */
export function demoHotels(): PublicHotel[] {
  const csv = fs.readFileSync(path.join(process.cwd(), "tests/fixtures/hotels/demo-hotels.csv"), "utf8");
  return buildHotels(csv, { today: "2026-12-17", allowDemo: true }).hotels;
}
