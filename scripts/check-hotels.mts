// npm run hotels:check: lists missing fields, and stops the website build if a published hotel is not ready. It runs at
// the start of npm run build. Add "-- --all" to list hidden research rows too.
import fs from "node:fs";
import path from "node:path";
import { checkPublished, formatMissing } from "./lib/hotel-check";
import { loadHotels, OUT_FILE, publicImageFolders, readAreaImages } from "./lib/hotel-files";

try {
  const { hotels, rows } = loadHotels();
  const fileExists = (p: string) => fs.existsSync(path.join("public", p));
  const problems = checkPublished({
    shipped: JSON.parse(fs.readFileSync(OUT_FILE, "utf8")),
    built: hotels,
    rows,
    photoFolders: publicImageFolders(),
    fileExists,
  });
  for (const i of Object.values(readAreaImages()))
    for (const f of [i.file, i.thumb]) if (!fileExists(f)) problems.push(`area photo file public${f} is missing`);

  console.log(formatMissing(rows, process.argv.includes("--all")));
  if (problems.length) {
    console.error(`\nHotels check FAILED (${problems.length}). Fix these before the website can be updated:`);
    for (const p of problems) console.error(`  - ${p}`);
    console.error("Help: docs/ADD_A_HOTEL.md");
    process.exitCode = 1;
  } else console.log(`\nHotels check passed: ${hotels.length} published.`);
} catch (e) {
  console.error(`Hotels check FAILED.\n${e instanceof Error ? e.message : e}`);
  process.exitCode = 1;
}
