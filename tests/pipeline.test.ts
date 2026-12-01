// Data pipeline logic (scripts/lib) on small fixtures.
import { describe, expect, test } from "vitest";
import { parseCsv } from "../scripts/lib/csv";
import { buildAirports, chooseZone, cleanCity, type ZoneTools } from "../scripts/lib/airports";
import { buildAirlines, type AirlineOverrides } from "../scripts/lib/airlines";
import { CountryIndex, flagEmoji, slugify } from "../scripts/lib/countries";
import { isValidZone } from "@/lib/aviation/timezones";

const ZONE_COUNTRIES: Record<string, string[]> = {
  "Asia/Jerusalem": ["IL"],
  "Asia/Amman": ["JO"],
  "Asia/Kolkata": ["IN"],
  "Asia/Dhaka": ["BD"],
  "America/Chicago": ["US"],
  "America/Denver": ["US"],
  "America/Winnipeg": ["CA"],
};
const tools: ZoneTools = {
  isValidZone,
  sameOffsets: (a, b) => a === b,
  zoneCountries: (z) => (ZONE_COUNTRIES[z] ? new Set(ZONE_COUNTRIES[z]) : undefined),
  countryZones: (cc) => Object.keys(ZONE_COUNTRIES).filter((z) => ZONE_COUNTRIES[z].includes(cc)),
};

describe("csv", () => {
  test("quoted fields, doubled quotes, \\N nulls, CRLF", () => {
    expect(parseCsv('a,"b, c","say ""hi""",\\N\r\n1,2,3,4\n')).toEqual([
      ["a", "b, c", 'say "hi"', ""],
      ["1", "2", "3", "4"],
    ]);
  });
});

describe("countries", () => {
  test("slug, flag, aliases", () => {
    expect(slugify("Côte d'Ivoire")).toBe("cote-d-ivoire");
    expect(slugify("Bosnia & Herzegovina")).toBe("bosnia-and-herzegovina");
    expect(flagEmoji("PK")).toBe("🇵🇰");
    const idx = new CountryIndex(new Map([["KR", "South Korea"]]));
    expect(idx.resolve("Republic of Korea")).toBe("KR");
    expect(idx.resolve("south korea")).toBe("KR");
    expect(idx.resolve("Atlantis")).toBeUndefined();
  });
});

describe("cleanCity", () => {
  test("keeps the town, drops county and parenthetical detail", () => {
    expect(cleanCity("Manchester, Greater Manchester")).toBe("Manchester");
    expect(cleanCity("Paris (Orly, Val-de-Marne)")).toBe("Paris");
    expect(cleanCity("Lahore")).toBe("Lahore");
    expect(cleanCity("")).toBe("");
  });
});

describe("chooseZone", () => {
  test("prefers the candidate that belongs to the airport's country", () => {
    const d = chooseZone(
      "IL",
      [
        { zone: "Asia/Amman", source: "mwgg" },
        { zone: "Asia/Jerusalem", source: "coordinates" },
      ],
      tools,
    );
    expect(d).toMatchObject({ zone: "Asia/Jerusalem", source: "coordinates", note: "in-country" });
  });
  test("keeps mwgg when both candidates are in-country", () => {
    const d = chooseZone(
      "US",
      [
        { zone: "America/Denver", source: "mwgg" },
        { zone: "America/Chicago", source: "coordinates" },
      ],
      tools,
    );
    expect(d).toMatchObject({ zone: "America/Denver", source: "mwgg" });
  });
  test("single-zone country fixes a cross-border candidate", () => {
    const d = chooseZone("IN", [{ zone: "Asia/Dhaka", source: "mwgg" }], tools);
    expect(d).toMatchObject({ zone: "Asia/Kolkata", source: "country", note: "single-zone-country" });
  });
  test("unresolved when nothing fits; null when nothing is valid", () => {
    expect(chooseZone("US", [{ zone: "America/Winnipeg", source: "coordinates" }], tools)?.note).toBe("unresolved");
    expect(chooseZone("US", [{ zone: "Not/AZone", source: "mwgg" }, { source: "coordinates" }], tools)).toBeNull();
  });
});

describe("buildAirports", () => {
  const row = (iata: string, type: string, name: string, extra: Record<string, string> = {}) => ({
    iata_code: iata,
    type,
    name,
    municipality: "Town",
    iso_country: "US",
    latitude_deg: "40",
    longitude_deg: "-100",
    scheduled_service: "yes",
    icao_code: "",
    gps_code: "",
    ident: "",
    ...extra,
  });
  test("duplicate IATA keeps the larger airport; closed and code-less rows are skipped; overrides apply", () => {
    const { airports, report } = buildAirports({
      rows: [
        row("AAA", "small_airport", "Small A"),
        row("AAA", "large_airport", "Big A"),
        row("BBB", "closed", "Closed B"),
        row("", "large_airport", "No code"),
        row("CCC", "medium_airport", "C Field", { municipality: "" }),
      ],
      countryNames: new Map([["US", "United States"]]),
      mwgg: {},
      tzFromCoords: () => "America/Chicago",
      overrides: { CCC: { city: "Cee City" } },
      ...tools,
    });
    expect(airports.map((a) => [a.iata, a.name, a.city])).toEqual([
      ["AAA", "Big A", "Town"],
      ["CCC", "C Field", "Cee City"],
    ]);
    expect(report.duplicates.length).toBe(1);
    expect(airports[0]).toMatchObject({ country: "United States", timeZone: "America/Chicago", type: "large" });
  });
  test("an airport with no valid zone is dropped and reported, never shipped", () => {
    const { airports, report } = buildAirports({
      rows: [row("DDD", "large_airport", "D")],
      countryNames: new Map(),
      mwgg: {},
      tzFromCoords: () => "Not/AZone",
      overrides: {},
      ...tools,
    });
    expect(airports).toEqual([]);
    expect(report.invalidZones.length).toBe(1);
  });
});

describe("buildAirlines", () => {
  const overrides: AirlineOverrides = {
    verifiedAt: "2026-12-01",
    upsert: [{ iata: "PA", icao: "ABQ", name: "Airblue", countryCode: "PK" }],
    remove: [{ iata: "9W", name: "Jet Airways", reason: "ceased" }],
  };
  const countries = new CountryIndex(
    new Map([
      ["PK", "Pakistan"],
      ["US", "United States"],
      ["IN", "India"],
    ]),
  );
  test("active filter, ceased removal, curated replacement, shifted-column repair, ordering", () => {
    const rows = parseCsv(
      [
        '1,"Old PA",\\N,"PA","OPA","OLDPA","United States","Y"',
        '2,"Jet Airways",\\N,"9W","JAI","JET AIRWAYS","India","Y"',
        '3,"Gone Air",\\N,"GA","GON","GONE","United States","N"',
        '4,"Alaska Airlines",\\N,"AS","ASA"," Inc.","ALASKA","Y"',
        '5,"Zeta Air",\\N,"ZZ","","","United States","Y"',
        '6,"Alpha Air",\\N,"ZZ","ALP","ALPHA","United States","Y"',
        '7,"Numbers",\\N,"12","NUM","","United States","Y"',
        "8,broken row",
      ].join("\n"),
    );
    const { airlines, report } = buildAirlines({ rows, overrides, countries });
    expect(airlines.map((a) => `${a.iata} ${a.name}`)).toEqual([
      "AS Alaska Airlines",
      "PA Airblue",
      "ZZ Alpha Air",
      "ZZ Zeta Air",
    ]);
    expect(airlines[0]).toMatchObject({ callsign: "ALASKA" });
    expect(airlines[0].country).toBeUndefined();
    expect(airlines[1]).toMatchObject({ source: "curated", country: "Pakistan", verifiedAt: "2026-12-01" });
    expect(report.removedCeased).toEqual(["9W Jet Airways (ceased)"]);
    expect(report.replacedByCurated).toEqual(['PA: "Old PA" -> "Airblue"']);
    expect(report.repairedRows).toEqual(["AS Alaska Airlines"]);
    expect(report.malformedRows).toBe(1);
    expect(report.sharedCodes).toEqual(["ZZ: Alpha Air | Zeta Air"]);
  });
});
