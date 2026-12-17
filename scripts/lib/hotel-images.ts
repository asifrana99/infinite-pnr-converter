/**
 * hotels-source/images/{slug}.jpg|png|webp + hotels-source/images.csv -> public/hotels/{slug}/cover.webp and
 * thumb.webp, with credits in data/hotels/images.json. Everything in public/ is on the website, so photos are only
 * imported for published hotels. Location data inside photos is dropped.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import type { HotelImage } from "../../src/types/hotel";
import { hotelImageSchema } from "../../src/lib/hotels/schema";
import { parseCsvObjects } from "./csv";
import { decodeCsv, readImages } from "./hotel-files";

export const COVER = { width: 960, height: 600 };
export const THUMB = { width: 480, height: 300 };
const MAX_BYTES = 25 * 1024 * 1024;
const TYPES = [".jpg", ".jpeg", ".png", ".webp"];

export interface ImageImport {
  imported: string[];
  skipped: { file: string; reason: string }[];
}

export async function importHotelImages(o: {
  sourceDir: string;
  outDir: string;
  manifestPath: string;
  publishedSlugs: ReadonlySet<string>;
}): Promise<ImageImport> {
  const r: ImageImport = { imported: [], skipped: [] };
  const dir = path.join(o.sourceDir, "images"),
    csv = path.join(o.sourceDir, "images.csv");
  const credits = new Map(
    fs.existsSync(csv)
      ? parseCsvObjects(decodeCsv(fs.readFileSync(csv)).replace(/^\uFEFF/, "")).map((c) => [c.slug?.trim(), c])
      : [],
  );
  const images: Record<string, HotelImage> = readImages(o.manifestPath);
  for (const file of fs.existsSync(dir) ? fs.readdirSync(dir).sort() : []) {
    const skip = (reason: string) => r.skipped.push({ file, reason });
    const slug = path.basename(file, path.extname(file));
    const credit = credits.get(slug);
    const full = path.join(dir, file);
    if (!TYPES.includes(path.extname(file).toLowerCase())) skip("use a JPG, PNG or WebP file");
    else if (r.imported.includes(slug)) skip("another photo with this slug was already used");
    else if (!o.publishedSlugs.has(slug)) skip("no published hotel has this slug (photos go public, so publish first)");
    else if (!credit) skip("no row in images.csv");
    else if (!credit.alt?.trim() || !credit.credit?.trim() || !credit.licence?.trim())
      skip("images.csv needs alt, credit and licence");
    else if (/^cc[ -]?by/i.test(credit.licence.trim()) && !credit.sourceUrl?.trim())
      skip("a Creative Commons photo needs its sourceUrl");
    else if (fs.statSync(full).size > MAX_BYTES) skip("file is over 25 MB");
    else {
      const entry = hotelImageSchema.safeParse({
        file: `/hotels/${slug}/cover.webp`,
        thumb: `/hotels/${slug}/thumb.webp`,
        alt: credit.alt,
        credit: credit.credit,
        licence: credit.licence,
        ...(credit.sourceUrl?.trim() ? { sourceUrl: credit.sourceUrl.trim() } : {}),
      });
      if (!entry.success) {
        skip(`images.csv: ${entry.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
        continue;
      }
      try {
        const upright = await sharp(fs.readFileSync(full)).rotate().toBuffer({ resolveWithObject: true });
        const { width, height } = upright.info;
        if (width < COVER.width || height < COVER.height) {
          skip(`too small (${width}x${height}); needs at least ${COVER.width}x${COVER.height}`);
          continue;
        }
        const webp = (size: typeof COVER) =>
          sharp(upright.data)
            .resize({ ...size, fit: "cover" })
            .webp({ quality: 78 })
            .toBuffer();
        const [cover, thumb] = await Promise.all([webp(COVER), webp(THUMB)]);
        fs.mkdirSync(path.join(o.outDir, slug), { recursive: true });
        fs.writeFileSync(path.join(o.outDir, slug, "cover.webp"), cover);
        fs.writeFileSync(path.join(o.outDir, slug, "thumb.webp"), thumb);
        images[slug] = entry.data;
        r.imported.push(slug);
      } catch {
        skip("not a valid image");
      }
    }
  }
  if (r.imported.length) {
    const sorted = Object.fromEntries(Object.entries(images).sort(([a], [b]) => a.localeCompare(b)));
    fs.mkdirSync(path.dirname(o.manifestPath), { recursive: true });
    fs.writeFileSync(o.manifestPath, JSON.stringify({ hotels: sorted }, null, 2) + "\n");
  }
  return r;
}
