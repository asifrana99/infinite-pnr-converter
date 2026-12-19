// npm run hotels:check: stops the website build if a published hotel is not ready. Runs at the start of npm run build.
import fs from "node:fs";
import path from "node:path";
import { HOTEL_VERIFIER_NAME } from "../src/lib/hotels/config";
import { checkPublished } from "./lib/hotel-check";
import { loadHotels, OUT_FILE, publicImageFolders } from "./lib/hotel-files";

try {
  const { hotels, rows } = loadHotels();
  const shipped = JSON.parse(fs.readFileSync(OUT_FILE, "utf8"));
  const problems = checkPublished({
    shipped,
    built: hotels,
    rows,
    verifierName: HOTEL_VERIFIER_NAME,
    photoFolders: publicImageFolders(),
    fileExists: (p) => fs.existsSync(path.join("public", p)),
  });
  if (problems.length) {
    console.error(`Hotels check FAILED (${problems.length}). The website was not built.`);
    for (const p of problems) console.error(`  - ${p}`);
    console.error("See docs/HOTELS_STAFF_GUIDE.md.");
    process.exitCode = 1;
  } else {
    const drafts = rows.filter((r) => r.state === "draft").length;
    console.log(`Hotels check passed: ${shipped.length} published, ${drafts} drafts kept off the website.`);
  }
} catch (e) {
  console.error(`Hotels check FAILED. The website was not built.\n${e instanceof Error ? e.message : e}`);
  process.exitCode = 1;
}
