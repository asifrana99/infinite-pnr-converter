// npm run hotels:import-images: see scripts/lib/hotel-images.ts. Run npm run hotels:build afterwards.
import { importHotelImages } from "./lib/hotel-images";
import { IMAGES_FILE, loadHotels, PUBLIC_DIR } from "./lib/hotel-files";

try {
  const r = await importHotelImages({
    sourceDir: "hotels-source",
    outDir: PUBLIC_DIR,
    manifestPath: IMAGES_FILE,
    publishedSlugs: new Set(loadHotels().hotels.map((h) => h.slug)),
  });
  console.log(`Photos imported: ${r.imported.length}`);
  for (const s of r.imported) console.log(`  ${s}`);
  if (r.skipped.length) console.log(`Skipped: ${r.skipped.length}`);
  for (const s of r.skipped) console.log(`  ${s.file}: ${s.reason}`);
  if (!r.imported.length && !r.skipped.length) console.log("No photos found in hotels-source/images/.");
  else console.log("Next: npm run hotels:build");
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
}
