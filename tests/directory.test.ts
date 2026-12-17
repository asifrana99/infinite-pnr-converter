// Directory search, detail-page data and sitemap (build plan §10, §13).
import { describe, expect, test } from "vitest";
import indexData from "@/data/airports-index.json";
import meta from "@/data/meta.json";
import { allAirlines, airlineCodes, airlinesInCountry } from "@/lib/aviation/airlines";
import { countryName, allCountries } from "@/lib/aviation/countries";
import { majorAirports, airportsInCountry, directoryAirports } from "@/lib/aviation/airports-directory";
import { expandAirportIndex, fold, indexAirlines, indexAirports, search } from "@/lib/directory/search";
import sitemap from "@/app/sitemap";
import { allHotels } from "@/lib/hotels/data";
import robots from "@/app/robots";

const rows = expandAirportIndex(indexData, countryName);
const airports = indexAirports(rows);
const airlines = indexAirlines([...allAirlines()]);
const firstAirport = (q: string) => search(airports, q, { sortKey: (a) => a.city })[0];
const firstAirline = (q: string) => search(airlines, q, { sortKey: (a) => a.name })[0];

describe("airport search", () => {
  test("index covers every airport and agrees with the directory file", () => {
    expect(rows.length).toBe(meta.counts.airports);
    expect(rows.find((r) => r.iata === "LHE")).toMatchObject({
      icao: "OPLA",
      city: "Lahore",
      country: "Pakistan",
      timeZone: "Asia/Karachi",
      type: "large",
    });
  });
  test("exact IATA and ICAO codes come first, any case", () => {
    expect(firstAirport("LHE").city).toBe("Lahore");
    expect(firstAirport("lhe").city).toBe("Lahore");
    expect(firstAirport("OPKC").iata).toBe("KHI");
    expect(firstAirport("dxb").iata).toBe("DXB");
  });
  test("city and name prefixes, multi-word, accents ignored", () => {
    expect(firstAirport("karachi").iata).toBe("KHI");
    expect(firstAirport("jinnah international").iata).toBe("KHI");
    expect(search(airports, "zurich", { sortKey: (a) => a.city }).some((a) => a.iata === "ZRH")).toBe(true);
    expect(fold("İstanbul Zürich")).toBe("istanbul zurich");
  });
  test("country and size filters", () => {
    const pk = search(airports, "", { sortKey: (a) => a.city, filter: (a) => a.countryCode === "PK" });
    expect(pk.length).toBe(allCountries().find((c) => c.code === "PK")!.airports);
    const major = search(airports, "", {
      sortKey: (a) => a.city,
      filter: (a) => a.type === "large" || a.type === "medium",
    });
    expect(major.length).toBe(meta.counts.majorAirports);
  });
  test("searching the full dataset is fast", () => {
    const t = performance.now();
    for (const q of ["l", "la", "lah", "lahore", "new y", "o", "pk", "dubai intl"])
      search(airports, q, { sortKey: (a) => a.city });
    expect(performance.now() - t).toBeLessThan(400);
  });
});

describe("airline search", () => {
  test("EK -> Emirates, ICAO PIA -> Pakistan International, name and callsign", () => {
    expect(firstAirline("EK").name).toBe("Emirates");
    expect(firstAirline("ek").name).toBe("Emirates");
    expect(firstAirline("PIA").iata).toBe("PK");
    expect(firstAirline("airblue").iata).toBe("PA");
    expect(firstAirline("skydubai").iata).toBe("FZ");
    expect(search(airlines, "qwertyzz", { sortKey: (a) => a.name })).toEqual([]);
  });
});

describe("detail pages and sitemap", () => {
  test("every airline code, major airport and country has exactly one sitemap URL", async () => {
    const urls = (await sitemap()).map((e) => e.url);
    const { hotels } = await allHotels(); // includes the demo hotels in tests
    const hotelPages = 1 + new Set(hotels.map((h) => h.city)).size + hotels.length;
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls.length).toBe(8 + hotelPages + airlineCodes().length + majorAirports().length + allCountries().length);
    expect(urls).toContain("https://pnr.infinitejourney.com.pk/airline/ek");
    expect(urls).toContain("https://pnr.infinitejourney.com.pk/airport/lhe");
    expect(urls).toContain("https://pnr.infinitejourney.com.pk/country/pakistan");
    expect(urls.length).toBeLessThan(50_000);
  });
  test("small airfields get no page but stay in the directory", async () => {
    const small = directoryAirports().filter((a) => a.type === "small");
    const urls = new Set((await sitemap()).map((e) => e.url));
    expect(small.length).toBeGreaterThan(0);
    expect(urls.has(`https://pnr.infinitejourney.com.pk/airport/${small[0].iata.toLowerCase()}`)).toBe(false);
  });
  test("country lists: Pakistan's carriers and airports, major first", () => {
    expect(airlinesInCountry("PK").map((a) => a.iata)).toEqual(expect.arrayContaining(["PK", "PA", "PF", "9P", "ER"]));
    const pk = airportsInCountry("PK");
    expect(pk[0].type === "large" || pk[0].type === "medium").toBe(true);
    expect(pk.map((a) => a.iata)).toEqual(expect.arrayContaining(["LHE", "KHI", "ISB"]));
  });
  test("robots allows crawling and points to the sitemap", () => {
    expect(robots()).toEqual({
      rules: { userAgent: "*", allow: "/" },
      sitemap: "https://pnr.infinitejourney.com.pk/sitemap.xml",
    });
  });
});

describe("stale records found through search", () => {
  test("Airblue only under PA (old ED record removed)", () => {
    expect(search(airlines, "airblue", { sortKey: (a) => a.name }).map((a) => a.iata)).toEqual(["PA"]);
  });
});

test("a shared code's logo belongs only to its main airline (VY: Vueling, not Formosa Airlines)", async () => {
  const { findAirlines } = await import("@/lib/aviation/airlines");
  const vy = findAirlines("VY");
  expect(vy[0].name).toMatch(/Vueling/);
  expect(vy.slice(1).some((a) => /Formosa/.test(a.name))).toBe(true);
});
