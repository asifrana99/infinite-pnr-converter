// npm run logos:fetch — downloads logos of major airlines from Wikimedia Commons into logos-source/ (git-ignored),
// then run `npm run logos:import`. The airline is matched on Wikidata by IATA *and* ICAO code (dissolved airlines
// are skipped); the small icon (P8972) is preferred over the full logo (P154) because it reads at badge size.
// Source and licence of every file are written to data/logo-sources.json (committed, for attribution).
// Files and licences are read through en.wikipedia.org (it serves the same Commons files and records), which
// also works on networks where commons.wikimedia.org and upload.wikimedia.org are unreachable.
import fs from "node:fs";
import path from "node:path";
import { MAJOR_AIRLINES } from "./lib/logos";

const UA = "pnr-logo-import/1.0 (airline logo import script)";
const root = process.cwd();
const outDir = path.join(root, "logos-source");
const sourcesPath = path.join(root, "data/logo-sources.json");

interface Airline {
  iata: string;
  icao?: string;
  name: string;
}
const ours = new Map<string, Airline>();
for (const a of JSON.parse(fs.readFileSync(path.join(root, "src/data/airlines.json"), "utf8")) as Airline[])
  if (!ours.has(a.iata)) ours.set(a.iata, a);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function get(url: string, init: RequestInit = {}, tries = 4): Promise<Response> {
  for (let i = 0; ; i++) {
    try {
      const res = await fetch(url, { ...init, headers: { "User-Agent": UA, ...(init.headers ?? {}) } });
      if (res.ok || i >= tries || (res.status !== 429 && res.status < 500)) return res;
    } catch (e) {
      if (i >= tries) throw e; // network error (reset, timeout): retry
    }
    await sleep(2000 * (i + 1));
  }
}

type Row = Record<string, { value: string } | undefined>;
async function sparql(codes: string[]): Promise<Row[]> {
  const q = `SELECT ?item ?itemLabel ?iata ?icao ?logo ?icon ?end ?links WHERE {
    VALUES ?iata { ${codes.map((c) => `"${c}"`).join(" ")} }
    ?item wdt:P229 ?iata . ?item wikibase:sitelinks ?links .
    OPTIONAL { ?item wdt:P230 ?icao } OPTIONAL { ?item wdt:P154 ?logo } OPTIONAL { ?item wdt:P8972 ?icon }
    OPTIONAL { ?item wdt:P576 ?end }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }`;
  const res = await get(`https://query.wikidata.org/sparql?${new URLSearchParams({ query: q })}`, {
    headers: { Accept: "application/sparql-results+json" },
  });
  if (!res.ok) throw new Error(`Wikidata query failed: HTTP ${res.status}`);
  return ((await res.json()) as { results: { bindings: Row[] } }).results.bindings;
}

const fileName = (commonsUrl: string) => decodeURIComponent(commonsUrl.split("Special:FilePath/")[1]);

async function licences(files: string[]): Promise<Map<string, { licence: string; page: string; author?: string }>> {
  const out = new Map<string, { licence: string; page: string; author?: string }>();
  for (let i = 0; i < files.length; i += 40) {
    const titles = files.slice(i, i + 40).map((f) => `File:${f}`);
    const url =
      "https://en.wikipedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=extmetadata|url&iiextmetadatafilter=LicenseShortName|Artist&titles=" +
      encodeURIComponent(titles.join("|"));
    const res = await get(url);
    const data = (await res.json()) as {
      query: {
        normalized?: { from: string; to: string }[];
        pages: Record<
          string,
          {
            title: string;
            imageinfo?: {
              descriptionurl: string;
              extmetadata?: { LicenseShortName?: { value: string }; Artist?: { value: string } };
            }[];
          }
        >;
      };
    };
    for (const p of Object.values(data.query.pages)) {
      const ii = p.imageinfo?.[0];
      if (!ii) continue;
      out.set(p.title.replace(/^File:/, "").replace(/_/g, " "), {
        licence: (ii.extmetadata?.LicenseShortName?.value ?? "unknown").replace(/<[^>]+>/g, ""),
        page: ii.descriptionurl,
        author:
          ii.extmetadata?.Artist?.value
            .replace(/<[^>]+>/g, "")
            .replace(/\s+/g, " ")
            .trim() || undefined,
      });
    }
    await sleep(500);
  }
  return out;
}

/** Wikidata logos checked by eye and left out, with the reason. */
const SKIP: Record<string, string> = {
  FJ: "Wikidata's logo is the old Air Pacific brand, not Fiji Airways",
};
const codes = MAJOR_AIRLINES.filter((c) => ours.has(c) && !SKIP[c]);
const rows: Row[] = [];
for (let i = 0; i < codes.length; i += 40) {
  rows.push(...(await sparql(codes.slice(i, i + 40))));
  await sleep(1000);
}

interface Pick {
  code: string;
  airline: string;
  wikidata: string;
  file: string;
  kind: "icon" | "logo";
}
const picks: Pick[] = [];
const missing: { code: string; reason: string }[] = Object.entries(SKIP).map(([code, reason]) => ({
  code,
  reason: `left out: ${reason}`,
}));
for (const code of codes) {
  const a = ours.get(code)!;
  // The airline's main entry (most Wikipedia articles) among active entries with the same codes. A subsidiary
  // or cargo arm sharing the codes is never used for its logo.
  const cands = rows
    .filter((r) => r.iata?.value === code && !r.end)
    .filter((r) => !a.icao || r.icao?.value === a.icao)
    .sort((x, y) => Number(y.links?.value ?? 0) - Number(x.links?.value ?? 0));
  const best = cands.find((r) => r.item?.value === cands[0]?.item?.value && (r.logo || r.icon));
  if (!best) {
    missing.push({ code, reason: `no logo on Wikidata for ${a.name}${a.icao ? ` (${a.icao})` : ""}` });
    continue;
  }
  const url = (best.icon ?? best.logo)!.value;
  picks.push({
    code,
    airline: /^Q\d+$/.test(best.itemLabel?.value ?? "") ? a.name : (best.itemLabel?.value ?? a.name),
    wikidata: best.item!.value.replace("http://", "https://"),
    file: fileName(url),
    kind: best.icon ? "icon" : "logo",
  });
}

const lic = await licences([...new Set(picks.map((p) => p.file))]);
fs.mkdirSync(outDir, { recursive: true });
const sources: Record<string, unknown> = {};
// Public domain or a free Creative Commons licence; "Fair use" files may only be used on Wikipedia itself.
const FREE = /^(public domain|pd\b|cc0|cc[ -]by(-sa)?[ -]\d)/i;
for (const p of picks) {
  const l0 = lic.get(p.file);
  if (!l0 || !FREE.test(l0.licence.trim())) {
    missing.push({ code: p.code, reason: `not freely licensed (${l0?.licence ?? "licence unknown"}): ${p.file}` });
    continue;
  }
  const src = `https://en.wikipedia.org/wiki/Special:FilePath/${encodeURIComponent(p.file)}?width=512`;
  const res = await get(src);
  if (!res.ok) {
    missing.push({ code: p.code, reason: `download failed (HTTP ${res.status}) for ${p.file}` });
    continue;
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const type = res.headers.get("content-type") ?? "";
  const ext = type.includes("png") ? ".png" : type.includes("jpeg") ? ".jpg" : type.includes("svg") ? ".svg" : "";
  if (!ext) {
    missing.push({ code: p.code, reason: `unexpected file type ${type}` });
    continue;
  }
  for (const old of fs.readdirSync(outDir))
    if (old.toUpperCase().startsWith(`${p.code}.`)) fs.rmSync(path.join(outDir, old));
  fs.writeFileSync(path.join(outDir, `${p.code}${ext}`), buf);
  const l = lic.get(p.file);
  sources[p.code] = {
    airline: p.airline,
    wikidata: p.wikidata,
    file: p.file,
    kind: p.kind,
    source: l?.page ?? `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(p.file.replace(/ /g, "_"))}`,
    licence: l?.licence ?? "unknown",
    ...(l?.author ? { author: l.author } : {}),
  };
  console.log(`  ${p.code.padEnd(3)} ${p.airline} <- ${p.file} (${p.kind}, ${l?.licence ?? "licence unknown"})`);
  await sleep(250);
}

const sorted = Object.fromEntries(Object.entries(sources).sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync(
  sourcesPath,
  JSON.stringify(
    {
      $comment:
        "Where each logo in public/airlines/ came from (Wikimedia Commons via Wikidata), with its licence. Written by `npm run logos:fetch`. Airline names and logos are trademarks of their owners.",
      logos: sorted,
    },
    null,
    2,
  ) + "\n",
);
console.log(`\nDownloaded ${Object.keys(sources).length} of ${codes.length} major airlines into logos-source/.`);
if (missing.length) {
  console.log(`Not found (${missing.length}):`);
  for (const m of missing) console.log(`  ${m.code}: ${m.reason}`);
}
console.log("Next: npm run logos:import");
