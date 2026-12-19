/** Shared file locations and loading for the hotel scripts. */
import fs from "node:fs";
import path from "node:path";
import type { HotelImage } from "../../src/types/hotel";
import { AREA_PHOTOS, areaImageSchema, hotelImageSchema } from "../../src/lib/hotels/schema";
import { buildHotels } from "./hotels";

export const CSV_FILE = "data/hotels/hotels.csv";
/** Credit, licence and source page of every hotel photo on the website. */
export const IMAGES_FILE = "data/hotels/photo-credits.json";
export const OUT_FILE = "src/data/hotels.json";
export const OUT_DIR = "src/data/hotels";
export const PUBLIC_DIR = "public/hotels";

/** Excel's plain "CSV" is not UTF-8 and would corrupt Arabic names and accents, so it is refused. */
export function decodeCsv(bytes: Buffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error('The CSV is not UTF-8. In Excel use "Save As > CSV UTF-8 (Comma delimited)".');
  }
}

export function readImages(file = IMAGES_FILE): Record<string, HotelImage> {
  if (!fs.existsSync(file)) return {};
  const { hotels } = JSON.parse(fs.readFileSync(file, "utf8")) as { hotels: Record<string, unknown> };
  return Object.fromEntries(Object.entries(hotels).map(([slug, i]) => [slug, hotelImageSchema.parse(i)]));
}
/** General pictures of Makkah and Madinah (Haram skyline and so on), kept apart from hotel photos. */
export function readAreaImages(file = IMAGES_FILE): Record<string, HotelImage> {
  if (!fs.existsSync(file)) return {};
  const { areas = {} } = JSON.parse(fs.readFileSync(file, "utf8")) as { areas?: Record<string, unknown> };
  return Object.fromEntries(Object.entries(areas).map(([slug, i]) => [slug, areaImageSchema.parse(i)]));
}

/** Dates are typed in Pakistan (UTC+5); a build server on UTC must not call today's date "in the future". */
const todayInPakistan = () => new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 10);

export const loadHotels = (today = todayInPakistan()) =>
  buildHotels(decodeCsv(fs.readFileSync(CSV_FILE)), {
    today,
    // A credited photo whose files are missing counts as no photo, so a page never shows a broken image.
    images: Object.fromEntries(
      Object.entries(readImages()).filter(([, i]) =>
        [i.file, i.thumb].every((f) => fs.existsSync(path.join("public", f))),
      ),
    ),
  });

/** Folders of hotel photos. */
export const publicImageFolders = (dir = PUBLIC_DIR) =>
  fs.existsSync(dir)
    ? fs
        .readdirSync(dir, { withFileTypes: true })
        .flatMap((d) => (d.isDirectory() && !AREA_PHOTOS.some((a) => a === d.name) ? [d.name] : []))
    : [];
