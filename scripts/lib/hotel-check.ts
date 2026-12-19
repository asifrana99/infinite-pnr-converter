/**
 * The pre-publish check: what must be true of every hotel before the website is built. It reads the data that ships
 * (src/data/hotels.json) as well as the spreadsheet, so a hand-edited or out-of-date file is caught too.
 */
import { isDeepStrictEqual } from "node:util";
import { OWN_SOURCE } from "../../src/lib/hotels/reference";
import { hotelImageSchema } from "../../src/lib/hotels/schema";
import type { PublicHotel } from "../../src/types/hotel";
import { sourceConflict, type RowReport } from "./hotels";

export interface PublishCheck {
  /** Contents of src/data/hotels.json. */
  shipped: readonly PublicHotel[];
  /** What hotels.csv gives now. */
  built: readonly PublicHotel[];
  rows: readonly RowReport[];
  /** Folder names in public/hotels. */
  photoFolders: readonly string[];
  /** Does a website path such as /hotels/x/cover.webp exist in public/? */
  fileExists: (webPath: string) => boolean;
}

/** One line per problem; empty when the website may be built. */
export function checkPublished(o: PublishCheck): string[] {
  const out: string[] = [];
  for (const r of o.rows)
    if (r.price)
      out.push(
        `row ${r.row} of hotels.csv (${r.name}) contains a price ("${r.price}"): remove it, this file is public`,
      );
  for (const r of o.rows)
    if (r.state === "skipped")
      for (const p of r.problems) out.push(`${r.slug || r.name || "(no name)"} (row ${r.row} of hotels.csv): ${p}`);

  for (const h of o.shipped) {
    const bad = (text: string) => out.push(`${h.slug}: ${text}`);
    h.published?.forEach((d, i) => {
      if (!d.sourceName?.trim()) bad(`distance ${i + 1} has no source`);
      if (!d.retrievedAt && d.sourceName !== OWN_SOURCE) bad(`distance ${i + 1} has no date`);
    });
    const conflict = h.published && sourceConflict(h.published);
    if (conflict) bad(conflict);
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

  const credited = new Set(o.shipped.flatMap((h) => (h.image ? [h.slug] : [])));
  for (const f of o.photoFolders)
    if (!credited.has(f))
      out.push(`public/hotels/${f} holds a photo that no published hotel credits: delete the folder`);
  const plain = (x: unknown) => JSON.parse(JSON.stringify(x));
  if (!isDeepStrictEqual(plain(o.shipped), plain(o.built)))
    out.push("src/data/hotels.json does not match hotels.csv: run npm run hotels:build and commit the result");
  return out;
}

/** What staff still have to fill in. Research drafts are only counted, unless `all` is set. */
export function formatMissing(rows: readonly RowReport[], all = false): string {
  const out: string[] = [];
  const line = (r: RowReport, what: string[]) => `  row ${r.row} ${r.name || "(no name)"}: ${what.join(", ")}`;
  const section = (title: string, lines: string[]) => {
    if (lines.length) out.push(...(out.length ? [""] : []), `${title} (${lines.length})`, ...lines);
  };
  section(
    'Published, with facts missing (the website says "Not listed")',
    rows.filter((r) => r.state === "published" && r.missing.length).map((r) => line(r, r.missing)),
  );
  const drafts = rows.filter((r) => r.state === "draft");
  const todo = (r: RowReport) => line(r, r.problems.length ? r.problems : ["ready: set publish to TRUE"]);
  section("Not published: fill these in, then set publish to TRUE", drafts.filter((r) => !r.research).map(todo));
  const research = drafts.filter((r) => r.research);
  if (all) section("Research drafts", research.map(todo));
  else if (research.length)
    out.push("", `${research.length} research drafts are not published (npm run hotels:check -- --all lists them).`);
  return out.join("\n");
}
