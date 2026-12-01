// Milestone 2 done-criteria (build plan §16) and data checks (§15) on the GENERATED files.
import { describe, expect, test } from "vitest";
import meta from "@/data/meta.json";
import { airportCount, allAirports, findAirport } from "@/lib/aviation/airports";
import { allAirlines, findAirline, findAirlines } from "@/lib/aviation/airlines";
import { allCountries, findCountry, findCountryBySlug } from "@/lib/aviation/countries";
import { directoryAirports, findDirectoryAirport, majorAirports } from "@/lib/aviation/airports-directory";
import { isValidZone } from "@/lib/aviation/timezones";
import { parsePnr } from "@/lib/pnr/parser";
import { buildItinerary } from "@/lib/pnr/itinerary";

describe("counts", () => {
  test("at least 9,000 airports and 750 airlines load", () => {
    expect(airportCount()).toBeGreaterThanOrEqual(9000);
    expect(allAirports().length).toBe(airportCount());
    expect(allAirlines().length).toBeGreaterThanOrEqual(750);
  });
  test("meta.json counts match the shipped files", () => {
    expect(meta.counts.airports).toBe(airportCount());
    expect(meta.counts.airports).toBe(directoryAirports().length);
    expect(meta.counts.majorAirports).toBe(majorAirports().length);
    expect(meta.counts.airlines).toBe(allAirlines().length);
    expect(meta.counts.countries).toBe(allCountries().length);
  });
  test("every source is recorded with a licence", () => {
    for (const s of meta.sources) expect(s.licence, s.url).toBeTruthy();
  });
});

describe("airports", () => {
  test("no duplicate IATA codes; converter and directory files agree", () => {
    const codes = allAirports().map((a) => a.iata);
    expect(new Set(codes).size).toBe(codes.length);
    for (const a of allAirports()) {
      const d = findDirectoryAirport(a.iata);
      expect(d?.timeZone, a.iata).toBe(a.timeZone);
      expect(d?.name, a.iata).toBe(a.name);
    }
  });
  test("every time zone is valid IANA", () => {
    const zones = new Set(allAirports().map((a) => a.timeZone));
    for (const z of zones) expect(isValidZone(z), z).toBe(true);
  });
  test.each([
    ["LHE", "Lahore", "PK", "Asia/Karachi"],
    ["KHI", "Karachi", "PK", "Asia/Karachi"],
    ["ISB", "Islamabad", "PK", "Asia/Karachi"],
    ["DXB", "Dubai", "AE", "Asia/Dubai"],
    ["DOH", "Doha", "QA", "Asia/Qatar"],
    ["JED", "Jeddah", "SA", "Asia/Riyadh"],
    ["MED", "Madinah", "SA", "Asia/Riyadh"],
    ["IST", "Istanbul", "TR", "Europe/Istanbul"],
    ["LHR", "London", "GB", "Europe/London"],
    ["JFK", "New York", "US", "America/New_York"],
  ])("%s resolves to %s (%s, %s)", (code, city, cc, tz) => {
    const a = findAirport(code);
    expect(a).toMatchObject({ iata: code, city, countryCode: cc, timeZone: tz, type: "large" });
    expect(a?.country).toBe(findCountry(cc)?.name);
    expect(findDirectoryAirport(code)?.icao).toMatch(/^[A-Z]{4}$/);
  });
  test("lookup is case- and space-insensitive; unknown codes are undefined, never invented", () => {
    expect(findAirport(" lhe ")?.iata).toBe("LHE");
    expect(findAirport("XXX")).toBeUndefined();
    expect(findAirport("QQQ")).toBeUndefined();
  });
  test("cross-border time zones are corrected by the country check", () => {
    expect(findAirport("BAH")?.timeZone).toBe("Asia/Bahrain");
    expect(findAirport("ETM")?.timeZone).toBe("Asia/Jerusalem");
    expect(findAirport("MLN")?.timeZone).toBe("Africa/Ceuta");
    expect(findAirport("GAM")?.timeZone).toBe("America/Nome");
  });
  test("full itinerary on real data: LHE-DXB-LHR durations", () => {
    const it = buildItinerary(
      parsePnr("1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100\n2  EK 003 K 12OCT 1 DXBLHR HK1  1520 1935"),
      { now: new Date("2026-11-06T00:00:00Z") },
    );
    expect(it.warnings).toEqual([]);
    expect(it.segments.map((s) => s.durationMinutes)).toEqual([180, 435]);
    expect(it.segments[1].destinationAirport?.city).toBe("London");
  });
});

describe("airlines", () => {
  test.each([
    ["PK", "Pakistan International Airlines"],
    ["PA", "Airblue"],
    ["PF", "AirSial"],
    ["9P", "Fly Jinnah"],
    ["ER", "SereneAir"],
    ["SV", "Saudia"],
    ["XY", "flynas"],
    ["F3", "flyadeal"],
    ["EK", "Emirates"],
    ["EY", "Etihad Airways"],
    ["QR", "Qatar Airways"],
    ["FZ", "flydubai"],
    ["G9", "Air Arabia"],
    ["WY", "Oman Air"],
    ["GF", "Gulf Air"],
    ["KU", "Kuwait Airways"],
    ["TK", "Turkish Airlines"],
    ["MS", "EgyptAir"],
  ])("%s is %s (curated, sole record for the code)", (code, name) => {
    expect(findAirline(code)).toMatchObject({ iata: code, name, source: "curated" });
    expect(findAirline(code)?.verifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(findAirlines(code).length).toBe(1);
  });
  test("ICAO codes confirmed by the owner (2026-12-01)", () => {
    expect(["PF", "9P", "ER", "F3"].map((c) => findAirline(c)?.icao)).toEqual(["SIF", "FJL", "SEP", "FAD"]);
  });
  test("Pakistani carriers carry country PK", () => {
    for (const c of ["PK", "PA", "PF", "9P", "ER"]) expect(findAirline(c)?.countryCode, c).toBe("PK");
  });
  test("ceased airlines are dropped", () => {
    for (const c of ["9W", "NL", "AB", "VX"]) expect(findAirline(c), c).toBeUndefined();
    expect(findAirline("AZ")?.name).toBe("ITA Airways");
  });
  test("shared codes: every record is reachable and the preferred one comes first", () => {
    expect(findAirlines("LH").map((a) => a.name)).toEqual(["Lufthansa", "Lufthansa Cargo"]);
    const counts = new Map<string, number>();
    for (const a of allAirlines()) counts.set(a.iata, (counts.get(a.iata) ?? 0) + 1);
    for (const [code, n] of counts) {
      expect(findAirlines(code).length).toBe(n);
      expect(findAirline(code)).toBe(findAirlines(code)[0]);
    }
  });
  test("airline codes are well formed; no field holds a placeholder", () => {
    for (const a of allAirlines()) {
      expect(a.iata).toMatch(/^[A-Z0-9]{2}$/);
      if (a.icao) expect(a.icao).toMatch(/^[A-Z]{3}$/);
      expect(a.name.trim()).toBe(a.name);
      for (const v of [a.name, a.callsign, a.country]) if (v !== undefined) expect(v).not.toMatch(/^(\\N|N\/A|-|)$/);
    }
  });
  test("unknown airline code returns undefined", () => {
    expect(findAirline("Q0")).toBeUndefined();
    expect(findAirlines("Q0")).toEqual([]);
  });
});

describe("countries", () => {
  test("airport and airline counts per country match the data", () => {
    for (const c of allCountries()) {
      expect(c.airports, c.code).toBe(allAirports().filter((a) => a.countryCode === c.code).length);
      expect(c.airlines, c.code).toBe(allAirlines().filter((a) => a.countryCode === c.code).length);
    }
  });
  test("slugs are unique and Pakistan is reachable by slug", () => {
    const slugs = allCountries().map((c) => c.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(findCountryBySlug("pakistan")).toMatchObject({ code: "PK", flag: "🇵🇰" });
    expect(findCountry("PK")!.airlines).toBeGreaterThanOrEqual(5);
  });
});
