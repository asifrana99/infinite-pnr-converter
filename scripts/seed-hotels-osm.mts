// npm run hotels:seed-osm: hotels in OpenStreetMap -> data/hotels/osm-candidates.csv for staff to review.
// One city only: npm run hotels:seed-osm -- madinah
// Data © OpenStreetMap contributors, ODbL. Overwrites the previous list; never touches hotels.csv.
import fs from "node:fs";
import { parseCsvObjects, toCsv } from "./lib/csv";
import { CANDIDATE_COLUMNS, overpassQuery, toCandidates, type OsmElement } from "./lib/hotels-osm";

const SERVERS = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter"];
const TRIES = 7;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The public servers are often busy and may answer 200 with an error page, so the body is checked too. */
async function fetchHotels(query: string): Promise<OsmElement[]> {
  let last = "";
  for (let i = 0; i < TRIES; i++) {
    if (i) await sleep(5000 * 2 ** (i - 1));
    try {
      const res = await fetch(SERVERS[i % SERVERS.length], {
        method: "POST",
        headers: { "User-Agent": "hotel-data-import/1.0" },
        body: new URLSearchParams({ data: query }),
        signal: AbortSignal.timeout(120_000),
      });
      const body = await res.text();
      if (res.ok && body.startsWith("{")) {
        const json = JSON.parse(body) as { elements: OsmElement[]; remark?: string };
        if (!json.remark && json.elements.length) return json.elements;
        last = json.remark ?? "no hotels returned";
      } else last = `HTTP ${res.status}`;
    } catch (e) {
      last = e instanceof Error ? e.message : String(e);
    }
  }
  throw new Error(`OpenStreetMap servers did not answer (${last}). Try again later; its old rows, if any, are kept.`);
}

const OUT = "data/hotels/osm-candidates.csv";
/** Saved per city: if the servers fail half way, the finished city is kept and the other keeps its old rows. */
let rows: Record<string, string | number | undefined>[] = fs.existsSync(OUT)
  ? parseCsvObjects(fs.readFileSync(OUT, "utf8").replace(/^\uFEFF/, ""))
  : [];
const wanted = (["makkah", "madinah"] as const).filter((c) => process.argv.length < 3 || process.argv.includes(c));
for (const city of wanted) {
  try {
    const c = toCandidates(await fetchHotels(overpassQuery(city)), city);
    rows = [...rows.filter((r) => r.city !== city), ...c.rows].sort(
      (a, b) => -String(a.city).localeCompare(String(b.city)),
    );
    fs.writeFileSync(OUT, toCsv(CANDIDATE_COLUMNS, rows));
    console.log(`${city}: ${c.rows.length} hotels saved to ${OUT} (${c.unnamed} without a name left out)`);
  } catch (e) {
    console.error(`${city}: ${e instanceof Error ? e.message : e}`);
    process.exitCode = 1;
  }
}
console.log("Data © OpenStreetMap contributors (ODbL). Nothing here is published automatically.");
