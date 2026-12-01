// Builds src/data/*.json from the cached open datasets + curated overrides in data/.
// Usage: npm run data:build   (after npm run data:fetch)
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import tzLookup from "@photostructure/tz-lookup";
import { isValidZone, utcToLocal } from "../src/lib/aviation/timezones";
import { parseCsv, parseCsvObjects } from "./lib/csv";
import { buildAirports, type AirportOverride, type MwggAirport } from "./lib/airports";
import { buildAirlines, type AirlineOverrides } from "./lib/airlines";
import { buildCountries, CountryIndex } from "./lib/countries";
import { CACHE_DIR, SOURCES } from "./sources";
import type { AirportType } from "../src/types/airport";

const MIN_AIRPORTS = 9000;
const offsetMin = (zone: string, ms: number) => {
  const l = utcToLocal(ms, zone);
  return (Date.UTC(l.year, l.month - 1, l.day, l.hour, l.minute) - ms) / 60_000;
};
const PROBES = [Date.UTC(2027, 0, 15, 12), Date.UTC(2027, 6, 15, 12)];
const sameOffsets = (a: string, b: string) => PROBES.every((t) => offsetMin(a, t) === offsetMin(b, t));
const MIN_AIRLINES = 750;
const OUT = "src/data";

const read = (f: string) => {
  const p = join(CACHE_DIR, f);
  if (!existsSync(p)) throw new Error(`Missing ${p}. Run "npm run data:fetch" first.`);
  return readFileSync(p, "utf8");
};
const readJson = <T,>(p: string) => JSON.parse(readFileSync(p, "utf8")) as T;
/** One array item per line: readable git diffs, small files. */
const lines = (items: unknown[]) => "[\n" + items.map((x) => JSON.stringify(x)).join(",\n") + "\n]";

// IANA zone -> countries (zone1970.tab lists several countries per zone; zone.tab one per zone, incl. links).
const zoneCountryMap = new Map<string, Set<string>>();
for (const f of ["zone1970.tab", "zone.tab"])
  for (const line of read(f).split(/\r?\n/)) {
    if (!line || line.startsWith("#")) continue;
    const [codes, , zone] = line.split("\t");
    const set = zoneCountryMap.get(zone) ?? new Set<string>();
    codes.split(",").forEach((c) => set.add(c));
    zoneCountryMap.set(zone, set);
  }

const zonesByCountry = new Map<string, string[]>();
for (const [zone, codes] of zoneCountryMap)
  for (const c of codes) zonesByCountry.set(c, [...(zonesByCountry.get(c) ?? []), zone]);

// Countries
const countryNames = new Map<string, string>(
  parseCsvObjects(read("countries.csv")).map((c) => [c.code, c.name] as [string, string]),
);
const countryIndex = new CountryIndex(countryNames);

// Airports
const airportOverrides = readJson<{ airports: Record<string, AirportOverride> }>(
  "data/airport-overrides.json",
).airports;
const { airports, report: ar } = buildAirports({
  rows: parseCsvObjects(read("airports.csv")),
  countryNames,
  mwgg: JSON.parse(read("mwgg-airports.json")) as Record<string, MwggAirport>,
  tzFromCoords: tzLookup,
  isValidZone,
  sameOffsets,
  zoneCountries: (z) => zoneCountryMap.get(z),
  countryZones: (c) => zonesByCountry.get(c) ?? [],
  overrides: airportOverrides,
});

// Airlines
const { airlines, report: lr } = buildAirlines({
  rows: parseCsv(read("airlines.dat")),
  overrides: readJson<AirlineOverrides>("data/airline-overrides.json"),
  countries: countryIndex,
});

const { countries, problems: countryProblems } = buildCountries(countryNames, airports, airlines);

// Guards: never ship a thin or broken dataset.
const failures: string[] = [];
if (airports.length < MIN_AIRPORTS) failures.push(`only ${airports.length} airports (< ${MIN_AIRPORTS})`);
if (airlines.length < MIN_AIRLINES) failures.push(`only ${airlines.length} airlines (< ${MIN_AIRLINES})`);
if (new Set(airports.map((a) => a.iata)).size !== airports.length) failures.push("duplicate airport IATA codes");
if (airports.some((a) => !isValidZone(a.timeZone))) failures.push("invalid time zone in output");
failures.push(...countryProblems);
if (failures.length) {
  console.error("Data build FAILED:\n- " + failures.join("\n- "));
  process.exit(1);
}

// Converter file: compact rows [iata, name, city, countryCode, tzIndex, type] with a shared zone table.
const TYPE_CODE: Record<AirportType, string> = { large: "L", medium: "M", small: "S", heliport: "H", seaplane: "W" };
const zones = [...new Set(airports.map((a) => a.timeZone))].sort();
const zoneIdx = new Map(zones.map((z, i) => [z, i]));
const compactRows = airports.map((a) => [
  a.iata,
  a.name,
  a.city,
  a.countryCode,
  zoneIdx.get(a.timeZone),
  TYPE_CODE[a.type!],
]);

mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "airports.json"), `{"zones":${JSON.stringify(zones)},\n"airports":${lines(compactRows)}}\n`);
writeFileSync(join(OUT, "airports-directory.json"), lines(airports) + "\n");
writeFileSync(join(OUT, "airlines.json"), lines(airlines) + "\n");
writeFileSync(join(OUT, "countries.json"), lines(countries) + "\n");

// Directory search index (loaded by /airports after first paint): compact rows
// [iata, icao, name, city, countryCode, zoneIndex, type, lat, lon]; coordinates rounded to ~1 km.
const indexRows = airports.map((a) => [
  a.iata,
  a.icao ?? "",
  a.name,
  a.city,
  a.countryCode,
  zoneIdx.get(a.timeZone),
  TYPE_CODE[a.type!],
  Math.round(a.lat! * 100) / 100,
  Math.round(a.lon! * 100) / 100,
]);
writeFileSync(
  join(OUT, "airports-index.json"),
  `{"zones":${JSON.stringify(zones)},\n"airports":${lines(indexRows)}}\n`,
);

// Valid detail-page keys for src/proxy.ts (it must stay small: it cannot load the full datasets).
const routeKeys = {
  airlines: [...new Set(airlines.map((a) => a.iata.toLowerCase()))].sort(),
  airports: airports.filter((a) => a.type === "large" || a.type === "medium").map((a) => a.iata.toLowerCase()),
  countries: countries.map((c) => c.slug),
};
writeFileSync(join(OUT, "route-keys.json"), JSON.stringify(routeKeys) + "\n");

// Flags (flag-icons, MIT): copy only the SVGs for countries we list. Emoji flags do not render on Windows.
const FLAG_SRC = "node_modules/flag-icons/flags/4x3";
const FLAG_OUT = "public/flags";
rmSync(FLAG_OUT, { recursive: true, force: true });
mkdirSync(FLAG_OUT, { recursive: true });
const missingFlags: string[] = [];
for (const c of countries) {
  const f = `${c.code.toLowerCase()}.svg`;
  if (existsSync(join(FLAG_SRC, f))) copyFileSync(join(FLAG_SRC, f), join(FLAG_OUT, f));
  else missingFlags.push(c.code);
}
copyFileSync("node_modules/flag-icons/LICENSE", join(FLAG_OUT, "LICENSE-flag-icons.txt"));
if (missingFlags.length) console.warn(`No flag SVG for: ${missingFlags.join(", ")} (shown without a flag)`);
console.log(`flags: ${readdirSync(FLAG_OUT).filter((f) => f.endsWith(".svg")).length} copied`);

const fetched = existsSync(join(CACHE_DIR, "sources.json"))
  ? readJson<Record<string, { sha256: string; fetchedAt: string }>>(join(CACHE_DIR, "sources.json"))
  : {};
const meta = {
  generatedAt: new Date().toISOString().slice(0, 10),
  counts: {
    airports: airports.length,
    majorAirports: airports.filter((a) => a.type === "large" || a.type === "medium").length,
    airlines: airlines.length,
    airlineCodes: new Set(airlines.map((a) => a.iata)).size,
    countries: countries.length,
    timeZones: zones.length,
  },
  timeZoneSources: ar.tzSources,
  timeZoneUnresolved: ar.tzUnresolved.length,
  sources: SOURCES.map((s) => ({
    name: s.name,
    url: s.url,
    licence: s.licence,
    homepage: s.homepage,
    sha256: fetched[s.id]?.sha256,
    fetchedAt: fetched[s.id]?.fetchedAt,
  })),
};
writeFileSync(join(OUT, "meta.json"), JSON.stringify(meta, null, 2) + "\n");

// Human-readable build report for review.
const list = (xs: string[], max = 60) =>
  xs.length
    ? xs
        .slice(0, max)
        .map((x) => `- ${x}`)
        .join("\n") + (xs.length > max ? `\n- … ${xs.length - max} more` : "")
    : "- none";
const report = `# Data build report (${meta.generatedAt})

Generated by \`npm run data:build\`. Review after every data refresh.

## Counts
${Object.entries(meta.counts)
  .map(([k, v]) => `- ${k}: ${v}`)
  .join("\n")}

## Airports
- Candidates (IATA code, not closed): ${ar.candidates}
- Time zone source: mwgg ${ar.tzSources.mwgg}, coordinates ${ar.tzSources.coordinates}
- Overrides applied: ${ar.overridesApplied.join(", ") || "none"}; unused: ${ar.overridesUnused.join(", ") || "none"}
- Time zones set by override: ${ar.tzSources.override}

### Duplicate IATA codes (one kept)
${list(ar.duplicates)}

### Dropped: no valid time zone
${list(ar.invalidZones)}

### Time zone: candidate from another country rejected
${list(ar.tzCorrectedByCountry, 100)}

### Time zone: no in-country candidate, country has one offset (country zone used)
${list(ar.tzSingleZoneCountry, 100)}

### Time zone UNRESOLVED: no candidate fits the country (add a timeZone override after checking)
${list(ar.tzUnresolved, 100)}

### Time zone: both candidates in-country but different offsets (mwgg kept; review)
Zones not listed for the country but with an equivalent offset (harmless): ${ar.tzEquivalentOffset}

${list(ar.tzDisagreements, 200)}

## Airlines
- airlines.dat rows: ${lr.rows}; malformed rows skipped: ${lr.malformedRows}; shifted rows repaired: ${lr.repairedRows.join(", ") || "none"}
- Active with IATA code: ${lr.activeWithIata}; exact duplicates merged: ${lr.exactDuplicatesMerged}

### Removed (ceased)
${list(lr.removedCeased)}

### Replaced by curated records
${list(lr.replacedByCurated)}

### Country names not matched to a code
${list(Object.entries(lr.unmatchedCountries).map(([k, v]) => `${k} (${v})`))}

### Codes shared by more than one record (preferred first)
${list(lr.sharedCodes, 200)}
`;
mkdirSync("data/reports", { recursive: true });
writeFileSync("data/reports/data-build-report.md", report);

console.log(
  `airports ${meta.counts.airports} (major ${meta.counts.majorAirports}), airlines ${meta.counts.airlines}, countries ${meta.counts.countries}, zones ${zones.length}`,
);
console.log(
  `tz: mwgg ${ar.tzSources.mwgg}, coords ${ar.tzSources.coordinates}, country ${ar.tzSources.country}, override ${ar.tzSources.override}, dropped ${ar.invalidZones.length} | rejected other-country ${ar.tzCorrectedByCountry.length}, single-zone ${ar.tzSingleZoneCountry.length}, equivalent ${ar.tzEquivalentOffset}, unresolved ${ar.tzUnresolved.length}, in-country offset conflicts ${ar.tzDisagreements.length}`,
);
console.log(
  `airlines: ceased removed ${lr.removedCeased.length}, replaced ${lr.replacedByCurated.length}, shared codes ${lr.sharedCodes.length}, unmatched countries ${Object.keys(lr.unmatchedCountries).length}`,
);
