// npm run hotels:build: data/hotels/hotels.csv -> src/data/hotels.json and src/data/hotels/{slug}.json, with a report.
import fs from "node:fs";
import path from "node:path";
import { formatReport } from "./lib/hotels";
import { loadHotels, OUT_DIR, OUT_FILE, publicImageFolders } from "./lib/hotel-files";

try {
  const { hotels, rows } = loadHotels();
  const live = new Set(hotels.map((h) => h.slug));
  fs.writeFileSync(OUT_FILE, hotels.length ? `[\n${hotels.map((h) => JSON.stringify(h)).join(",\n")}\n]\n` : "[]\n");
  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const f of fs.readdirSync(OUT_DIR))
    if (f.endsWith(".json") && !live.has(path.basename(f, ".json"))) fs.rmSync(path.join(OUT_DIR, f));
  for (const h of hotels) fs.writeFileSync(path.join(OUT_DIR, `${h.slug}.json`), JSON.stringify(h, null, 2) + "\n");
  const orphans = publicImageFolders().filter((s) => !live.has(s));
  console.log(formatReport(rows, orphans));
  console.log(`\nWrote ${OUT_FILE} (${hotels.length} hotels).`);
} catch (e) {
  console.error(`Hotels build stopped; nothing was changed.\n${e instanceof Error ? e.message : e}`);
  process.exitCode = 1;
}
