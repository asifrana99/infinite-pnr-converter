/**
 * The pre-publish check: what must be true of every hotel before the website is built. It reads the data that ships
 * (src/data/hotels.json) as well as the spreadsheet, so a hand-edited or out-of-date file is caught too.
 */
import { isDeepStrictEqual } from "node:util";
import { hotelImageSchema } from "../../src/lib/hotels/schema";
import type { PublicHotel } from "../../src/types/hotel";
import { sourceConflict, type RowReport } from "./hotels";

export interface PublishCheck {
  /** Contents of src/data/hotels.json. */
  shipped: readonly PublicHotel[];
  /** What hotels.csv gives now. */
  built: readonly PublicHotel[];
  rows: readonly RowReport[];
  /** HOTEL_VERIFIER_NAME */
  verifierName: string;
  /** Folder names in public/hotels. */
  photoFolders: readonly string[];
  /** Does a website path such as /hotels/x/cover.webp exist in public/? */
  fileExists: (webPath: string) => boolean;
}

/** One line per problem; empty when the website may be built. */
export function checkPublished(o: PublishCheck): string[] {
  const out: string[] = [];
  for (const r of o.rows)
    if (r.state === "skipped")
      for (const p of r.problems) out.push(`${r.slug || r.name || "(no name)"} (row ${r.row} of hotels.csv): ${p}`);

  for (const h of o.shipped) {
    const bad = (text: string) => out.push(`${h.slug}: ${text}`);
    if (!h.published?.length) bad("has no published distance");
    h.published?.forEach((d, i) => {
      if (!d.sourceName?.trim()) bad(`distance ${i + 1} has no source`);
      if (!d.retrievedAt) bad(`distance ${i + 1} has no date`);
    });
    const conflict = h.published && sourceConflict(h.published);
    if (conflict) bad(conflict);
    if (!h.verifiedBy || !h.verifiedAt) bad("has no verifier (fill verified_by and verified_at)");
    // No photo is fine: the page shows the placeholder. A photo without its full credit is not.
    if (h.image) {
      for (const [key, name] of [
        ["credit", "credit"],
        ["licence", "licence"],
        ["sourceUrl", "source page"],
        ["alt", "description (alt)"],
      ] as const)
        if (!h.image[key]?.trim()) bad(`photo has no ${name}`);
      const { error } = hotelImageSchema.safeParse(h.image);
      for (const i of error?.issues ?? [])
        if (h.image[i.path[0] as keyof typeof h.image]) bad(`photo ${i.path.join(".")} ${i.message}`);
      for (const f of [h.image.file, h.image.thumb]) if (f && !o.fileExists(f)) bad(`photo file public${f} is missing`);
    }
  }
  if (o.shipped.length && !o.verifierName.trim())
    out.push("no verifier name is set: fill HOTEL_VERIFIER_NAME in src/lib/hotels/config.ts");

  const credited = new Set(o.shipped.flatMap((h) => (h.image ? [h.slug] : [])));
  for (const f of o.photoFolders)
    if (!credited.has(f))
      out.push(`public/hotels/${f} holds a photo that no published hotel credits: delete the folder`);
  const plain = (x: unknown) => JSON.parse(JSON.stringify(x));
  if (!isDeepStrictEqual(plain(o.shipped), plain(o.built)))
    out.push("src/data/hotels.json does not match hotels.csv: run npm run hotels:build and commit the result");
  return out;
}
