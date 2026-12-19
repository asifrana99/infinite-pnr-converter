// @vitest-environment happy-dom
// Hotel finder (HOTELS_FEATURE_PLAN.md H2): filters, URL round trip, sorting, labels, demo data never in production.
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeAll, describe, expect, test, vi } from "vitest";
import { HotelFinderView } from "@/components/hotels/HotelFinder";
import { hotelsIn } from "@/lib/hotels/data";
import { demoHotels } from "@/lib/hotels/demo";
import {
  categoryCounts,
  filterOptions,
  filtersToQuery,
  findHotels,
  NO_FILTERS,
  parseFilters,
  withoutWalkingTime,
  type HotelFilters,
} from "@/lib/hotels/finder";
import { accessText, calculatedText, distanceCredit, distanceText, shuttleText } from "@/lib/hotels/labels";
import type { PublicHotel } from "@/types/hotel";

const DEMO = demoHotels();
const makkah = DEMO.filter((h) => h.city === "makkah");
const madinah = DEMO.filter((h) => h.city === "madinah");
const by = (slug: string) => DEMO.find((h) => h.slug === slug)!;
const slugs = (hotels: PublicHotel[], change: Partial<HotelFilters>) =>
  findHotels(hotels, { ...NO_FILTERS, ...change }).map((h) => h.slug);
const like = (change: Partial<PublicHotel>): PublicHotel => ({ ...by("demo-five-makkah"), ...change });

describe("filters", () => {
  test("Economy + 5 Star shows both categories together", () => {
    expect(slugs(makkah, { cat: ["economy", "5-star"] })).toEqual(["demo-five-makkah", "demo-economy-makkah"]);
    expect(slugs(makkah, { cat: [] })).toHaveLength(3);
  });

  test("walking time and access combine; several choices in one group add up", () => {
    expect(slugs(makkah, { band: ["under-5"], access: ["walking"] })).toEqual(["demo-five-makkah"]);
    expect(slugs(makkah, { band: ["under-5"], access: ["shuttle-only"] })).toEqual([]);
    expect(slugs(makkah, { access: ["walking", "shuttle-only"] })).toEqual(["demo-five-makkah", "demo-economy-makkah"]);
    // "Shuttle service" without detail is found by both shuttle choices; unknown access by none.
    const shuttle = like({ slug: "s", access: undefined, shuttle: { available: true } });
    expect(slugs([shuttle], { access: ["shuttle-only"] })).toEqual(["s"]);
    expect(slugs([shuttle], { access: ["walking"] })).toEqual([]);
    expect(slugs([{ ...shuttle, shuttle: undefined }], { access: ["walking", "shuttle-only"] })).toEqual([]);
  });

  test("area, street, gate and photo", () => {
    expect(slugs(makkah, { area: "Misfalah" })).toEqual(["demo-three-makkah"]);
    expect(slugs(makkah, { area: "Demo Street, East" })).toEqual(["demo-economy-makkah"]);
    expect(slugs(makkah, { gate: "Demo Gate" })).toEqual(["demo-five-makkah"]);
    expect(slugs(makkah, { photo: true })).toEqual([]);
    expect(slugs(madinah, { photo: true })).toEqual(["demo-four-madinah"]);
  });

  test("search: name, area, street and Arabic name; case, accents and punctuation ignored", () => {
    expect(slugs(makkah, { q: "corniche" })).toEqual(["demo-five-makkah"]);
    expect(slugs(makkah, { q: "  EAST demo-street " })).toEqual(["demo-economy-makkah"]);
    expect(slugs(makkah, { q: "فندق" })).toEqual(["demo-five-makkah"]);
    expect(slugs([like({ name: "Le Méridien Al-Tawhid" })], { q: "meridien al tawhid" })).toHaveLength(1);
    expect(slugs(makkah, { q: "nowhere" })).toEqual([]);
  });

  test("chip counts follow the other filters but not the chosen categories", () => {
    const counts = categoryCounts(makkah, { ...NO_FILTERS, cat: ["5-star"], access: ["walking", "walking-shuttle"] });
    expect(counts).toEqual({ all: 2, economy: 0, "3-star": 1, "4-star": 0, "5-star": 1, unconfirmed: 0 });
  });

  test("hotels with no walking time are counted, not silently dropped", () => {
    const noTime = like({ slug: "no-time", distanceBand: null });
    expect(withoutWalkingTime([noTime, ...makkah], { ...NO_FILTERS, band: ["under-5"] })).toBe(1);
    expect(withoutWalkingTime([noTime], NO_FILTERS)).toBe(0);
  });
});

describe("sorting", () => {
  test("nearest, name, and stars with unrated hotels last", () => {
    expect(slugs(makkah, {})).toEqual(["demo-five-makkah", "demo-three-makkah", "demo-economy-makkah"]);
    expect(slugs(makkah, { sort: "name" })).toEqual(["demo-economy-makkah", "demo-five-makkah", "demo-three-makkah"]);
    expect(slugs(makkah, { sort: "stars" })).toEqual(["demo-five-makkah", "demo-three-makkah", "demo-economy-makkah"]);
  });

  test("distance available: hotels with a published distance first, each group by name", () => {
    const none = like({ slug: "none", name: "AAA", published: [] });
    expect(slugs([none, ...makkah], { sort: "distance" })).toEqual([
      "demo-economy-makkah",
      "demo-five-makkah",
      "demo-three-makkah",
      "none",
    ]);
    expect(parseFilters(new URLSearchParams("sort=distance"), filterOptions(makkah)).sort).toBe("distance");
  });

  test("a hotel without coordinates is placed by its published distance", () => {
    // 12 min walk is about 550 m straight-line, so just after the hotel calculated at about 530 m.
    expect(slugs(madinah, {})).toEqual(["demo-four-madinah", "demo-economy-madinah"]);
    const near = like({
      slug: "near",
      straightLineMeters: null,
      published: [{ ...by("demo-four-madinah").published[0], value: 0.1, unit: "km" }],
    });
    expect(slugs([...makkah, near], {})[0]).toBe("near");
  });
});

describe("filters in the page address", () => {
  const options = filterOptions(makkah);
  const parse = (query: string) => parseFilters(new URLSearchParams(query), options);

  test("readable, and reading it back gives the same filters", () => {
    expect(filtersToQuery({ ...NO_FILTERS, cat: ["economy", "5-star"], access: ["walking"] })).toBe(
      "?cat=economy,5-star&access=walking",
    );
    const all: HotelFilters = {
      cat: ["economy", "4-star"],
      band: ["under-5", "15-plus"],
      access: ["walking", "shuttle-only"],
      area: "Demo Street, East",
      gate: "Demo Gate",
      photo: true,
      q: "tower & سكن, 50% + #1",
      sort: "stars",
      view: "table",
    };
    expect(parse(filtersToQuery(all))).toEqual(all);
    expect(filtersToQuery(NO_FILTERS)).toBe("");
    expect(parse("")).toEqual(NO_FILTERS);
  });

  test("unknown values are ignored", () => {
    expect(parse("?cat=luxury,5-star&dist=x&access=&area=Nowhere&gate=Nope&sort=price&view=map&photo=yes")).toEqual({
      ...NO_FILTERS,
      cat: ["5-star"],
    });
    // Links saved before the verified filter was removed still open.
    expect(parse("?verified=1")).toEqual(NO_FILTERS);
  });
});

describe("labels", () => {
  test("the calculated distance says straight-line and what it is measured to", () => {
    expect(calculatedText(by("demo-four-madinah"))).toBe("≈ 0.5 km straight-line to the mosque centre (calculated)");
    expect(calculatedText(by("demo-five-makkah"))).toBe("≈ 0.3 km straight-line to the Kaaba (calculated)");
    expect(calculatedText(by("demo-economy-madinah"))).toBeNull();
  });

  test("published distances keep the source's own value and measuring point", () => {
    const five = by("demo-five-makkah");
    expect(distanceText(five.published[0], "makkah")).toBe("4 min walk from Demo Gate");
    expect(distanceText(five.published[1], "makkah")).toBe("300 m from Masjid al-Haram");
    expect(distanceText({ ...five.published[1], from: "gate" }, "madinah")).toBe(
      "300 m from a gate of Masjid an-Nabawi",
    );
    expect(distanceText(by("demo-three-makkah").published[0], "makkah")).toBe(
      "950 m walking distance from Masjid al-Haram",
    );
    expect(distanceCredit(five.published[0])).toBe("As listed by Demo supplier sheet (invented), 17 Dec 2026");
  });

  test("walking time: published as is, ours marked est., none invented", () => {
    expect(accessText(by("demo-five-makkah"))).toBe("Walking · 4 min");
    expect(accessText(by("demo-three-makkah"))).toMatch(/^Walking \+ shuttle · est\. \d+ min$/);
    expect(accessText(by("demo-economy-makkah"))).toBe("Shuttle only");
    expect(accessText(like({ published: [], walkMinutesPublished: undefined, estWalkMinutes: null }))).toBe("Walking");
    expect(shuttleText(by("demo-economy-makkah"))).toBe("Every 30 minutes, free");
    expect(shuttleText(by("demo-three-makkah"))).toBeNull();
  });
});

describe("demo hotels", () => {
  afterEach(() => vi.unstubAllEnvs());

  test("shown in development and tests, never in production", async () => {
    expect(await hotelsIn("makkah")).toMatchObject({ demo: true });
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("HOTELS_DEMO_ONLY", "1");
    for (const city of ["makkah", "madinah"] as const) {
      const live = await hotelsIn(city);
      expect(live.demo).toBe(false);
      expect(live.hotels.filter((h) => /demo/i.test(h.slug + h.name))).toEqual([]);
    }
  });
});

describe("long lists", () => {
  beforeAll(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  });

  test("24 at a time, then Show more", async () => {
    const hotels = Array.from({ length: 30 }, (_, i) => like({ slug: `h${i}`, name: `Hotel ${i}` }));
    const host = document.createElement("div");
    const root = createRoot(host);
    await act(async () => root.render(<HotelFinderView city="makkah" hotels={hotels} query="" />));
    expect(host.querySelectorAll("article")).toHaveLength(24);
    expect(host.querySelector("[role=status]")!.textContent).toBe("Showing 24 of 30 hotels");
    const more = [...host.querySelectorAll("button")].find((b) => b.textContent === "Show 6 more")!;
    await act(async () => more.click());
    expect(host.querySelectorAll("article")).toHaveLength(30);
    await act(async () => root.unmount());
  });
});
