// npm run logos:import — see scripts/lib/logos.ts.
import fs from "node:fs";
import path from "node:path";
import { coverage, importLogos, MAX_BYTES } from "./lib/logos";

const root = process.cwd();
const airlines = JSON.parse(fs.readFileSync(path.join(root, "src/data/airlines.json"), "utf8")) as {
  iata: string;
  name: string;
}[];
const names = new Map<string, string>();
for (const a of airlines) if (!names.has(a.iata)) names.set(a.iata, a.name);
const known = new Set(names.keys());

const sourceDir = path.join(root, "logos-source");
const r = await importLogos({
  sourceDir,
  outDir: path.join(root, "public/airlines"),
  manifestPath: path.join(root, "data/logos.json"),
  knownCodes: known,
});

const line = (s = "") => console.log(s);
line("Airline logo import");
line("===================");
if (r.sourceMissing) line(`No logos-source/ folder found at ${sourceDir}. Nothing imported; existing logos kept.`);
line(`Imported: ${r.imported.length}`);
for (const i of r.imported) line(`  ${i.code.padEnd(3)} ${i.from} -> public${i.file} (${i.hash})`);
if (r.duplicates.length) {
  line(`Duplicates (one logo per code; SVG preferred, then PNG, WebP, JPG): ${r.duplicates.length}`);
  for (const d of r.duplicates) line(`  ${d.code}: used ${d.used}, ignored ${d.ignored.join(", ")}`);
}
if (r.skipped.length) {
  line(`Skipped: ${r.skipped.length}`);
  for (const s of r.skipped) line(`  ${s.file}: ${s.reason}`);
}
if (r.removed.length) line(`Removed from data/logos.json (PNG missing): ${r.removed.join(", ")}`);

const c = coverage(Object.keys(r.manifest.logos), known);
line();
line("Coverage");
line("--------");
line(`Airlines with a logo: ${c.have} of ${c.total} (${((c.have / c.total) * 100).toFixed(1)}%)`);
line(`Top ${c.topTotal} airlines with a logo: ${c.topTotal - c.missingTop.length} of ${c.topTotal}`);
if (c.missingTop.length) {
  line(`Still missing (${c.missingTop.length}) - add these files to logos-source/:`);
  for (const code of c.missingTop)
    line(`  ${`${code}.svg`.padEnd(8)} or ${`${code}.png`.padEnd(8)} ${names.get(code) ?? "(not in airline list)"}`);
}
line();
line(
  `Files: logos-source/{IATA}.svg|png|webp|jpg, up to ${MAX_BYTES / 1024 / 1024} MB, at least 48 px. SVG or a large transparent PNG gives the sharpest result.`,
);
