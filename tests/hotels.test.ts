// Hotel data foundation (HOTELS_FEATURE_PLAN.md H1): schema, distance maths, CSV build, photos, OpenStreetMap list.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import {
  bandForMinutes,
  calculate,
  estimateWalkMinutes,
  haversineMeters,
  publishedVsCalculated,
} from "@/lib/hotels/distance";
import { REFERENCE } from "@/lib/hotels/reference";
import { hotelSchema } from "@/lib/hotels/schema";
import type { Hotel } from "@/types/hotel";
import { parseCsvObjects, toCsv } from "../scripts/lib/csv";
import { buildHotels, formatReport, HOTEL_COLUMNS } from "../scripts/lib/hotels";
import { decodeCsv, loadHotels, OUT_DIR, OUT_FILE, publicImageFolders, readImages } from "../scripts/lib/hotel-files";
import { importHotelImages } from "../scripts/lib/hotel-images";
import { overpassQuery, toCandidates } from "../scripts/lib/hotels-osm";

const TODAY = "2026-12-17";
const DEMO = fs.readFileSync("tests/fixtures/hotels/demo-hotels.csv", "utf8");
const demoRows = () => parseCsvObjects(DEMO.replace(/^\uFEFF/, ""));
const demo = () => buildHotels(DEMO, { today: TODAY, allowDemo: true });
/** Builds one complete hotel row with some cells changed. */
const row = (change: Record<string, string> = {}) => ({
  ...demoRows().find((r) => r.slug === "demo-five-makkah")!,
  slug: "test-hotel-makkah",
  name: "Test Hotel",
  ...change,
});
const build = (...rows: Record<string, string>[]) => buildHotels(toCsv(HOTEL_COLUMNS, rows), { today: TODAY });
const problems = (change: Record<string, string>) => build(row(change)).rows[0].problems.join("\n");

const HOTEL: Hotel = {
  slug: "x",
  name: "X",
  city: "makkah",
  category: "5-star",
  officialStars: null,
  area: "Ajyad",
  published: [
    { value: 250, unit: "m", from: "haram", measure: "unspecified", sourceName: "Hotel", retrievedAt: TODAY },
  ],
  access: "walking",
  status: "active",
};

describe("distance maths", () => {
  test("haversine against known distances", () => {
    expect(haversineMeters({ lat: 0, lon: 0 }, { lat: 0, lon: 1 })).toBeCloseTo(111_194.9, 0);
    expect(haversineMeters({ lat: 10, lon: 20 }, { lat: 10, lon: 20 })).toBe(0);
    // London to Paris city centres: about 344 km.
    expect(haversineMeters({ lat: 51.5074, lon: -0.1278 }, { lat: 48.8566, lon: 2.3522 }) / 1000).toBeCloseTo(343.6, 0);
    // The two mosques are about 338 km apart.
    expect(haversineMeters(REFERENCE.makkah, REFERENCE.madinah) / 1000).toBeGreaterThan(335);
    expect(haversineMeters(REFERENCE.makkah, REFERENCE.madinah) / 1000).toBeLessThan(342);
  });

  test("walk estimate rounds up at a slow pace", () => {
    expect([0, 46, 47, 230, 231, 1000].map(estimateWalkMinutes)).toEqual([0, 1, 2, 5, 6, 22]);
  });

  test("bands at each boundary", () => {
    expect([1, 4, 5, 9, 10, 14, 15, 60].map(bandForMinutes)).toEqual([
      "under-5",
      "under-5",
      "5-10",
      "5-10",
      "10-15",
      "10-15",
      "15-plus",
      "15-plus",
    ]);
  });

  test("a published walking time beats the estimate; shuttle-only is always the last band", () => {
    const at = { lat: 21.4165, lon: 39.8225 };
    const est = calculate({ ...HOTEL, ...at });
    expect(est.straightLineMeters).toBeGreaterThan(700);
    expect(est.estWalkMinutes).toBe(estimateWalkMinutes(est.straightLineMeters!));
    expect(est.distanceBand).toBe("15-plus");
    expect(calculate({ ...HOTEL, ...at, walkMinutesPublished: 8 })).toMatchObject({
      estWalkMinutes: null,
      distanceBand: "5-10",
    });
    const listed = [{ ...HOTEL.published[0], value: 3, unit: "min-walk" as const }];
    expect(calculate({ ...HOTEL, published: listed }).distanceBand).toBe("under-5");
    expect(calculate({ ...HOTEL, published: listed, access: "shuttle-only" }).distanceBand).toBe("15-plus");
  });

  test("nothing is guessed without coordinates or a walking time", () => {
    expect(calculate(HOTEL)).toEqual({ straightLineMeters: null, estWalkMinutes: null, distanceBand: null });
  });

  test("published and calculated distances are compared like with like", () => {
    const d = HOTEL.published[0];
    expect(publishedVsCalculated({ ...d, value: 1.3, unit: "km", measure: "walking" }, 1000)).toBeCloseTo(0);
    expect(publishedVsCalculated({ ...d, value: 500 }, 1000)).toBeCloseTo(0.5);
    expect(publishedVsCalculated({ ...d, value: 22, unit: "min-walk" }, 1000)).toBe(0);
  });
});

describe("validation", () => {
  test("a complete row publishes", () => {
    const r = build(row());
    expect(r.rows[0]).toMatchObject({ state: "published", problems: [] });
    expect(hotelSchema.safeParse(HOTEL).success).toBe(true);
  });

  test.each([
    ["missing source", { dist1_source: "" }, "dist1_source: is missing"],
    ["missing date", { dist1_date: "" }, "dist1_date: is missing"],
    ["bad unit", { dist1_unit: "miles" }, 'dist1_unit: "miles" must be one of m, km, min-walk'],
    ["Excel-changed date", { dist1_date: "12/17/2026" }, "dist1_date: must be a real date written as YYYY-MM-DD"],
    ["impossible date", { dist1_date: "2026-02-30" }, "dist1_date: must be a real date"],
    ["future date", { dist1_date: "2026-12-18" }, "dist1_date: is in the future"],
    ["text in a number", { dist1_value: "about 250" }, 'dist1_value: "about 250" must be a number'],
    ["absurd distance", { dist1_value: "900" }, "dist1_value: 900 min-walk is too far"],
    ["wrong mosque", { dist2_from: "nabawi" }, 'dist2_from: "nabawi" is in the other city'],
    ["unknown category", { category: "luxury" }, 'category: "luxury" must be one of economy, 3-star'],
    [
      "differing stars without a rating",
      { official_stars: "", stars_differ: "TRUE" },
      "stars_differ: needs the higher",
    ],
    ["economy with 5 stars", { category: "economy" }, "category: economy is for 1 and 2 star or unrated hotels"],
    ["2 stars outside economy", { official_stars: "2" }, "category: a 2 star hotel belongs in economy"],
    ["six stars", { official_stars: "6" }, 'official_stars: "6" must be 1 to 5'],
    ["stars without a source", { stars_source: "" }, "stars_source: say who published"],
    ["impossible latitude", { lat: "214.2" }, "lat:"],
    ["swapped coordinates", { lat: "39.827", lon: "21.4199" }, "km from Masjid al-Haram"],
    ["half a coordinate", { lon: "" }, "lon: latitude and longitude must be given together"],
    ["gate without a source", { details_source: "" }, "details_source: say where"],
    ["shuttle contradiction", { access: "shuttle-only", shuttle_available: "FALSE" }, "shuttle_available: is FALSE"],
    ["unsafe link", { website: "javascript:alert(1)" }, "website: must be a full web address"],
    ["reserved slug", { slug: "makkah" }, "slug: is reserved"],
    ["bad slug", { slug: "../x" }, "slug: use small letters"],
    ["closed hotel", { status: "closed" }, "status: closed hotels are not shown"],
    ["unclear publish", { publish: "maybe" }, 'publish: "maybe" must be TRUE or FALSE'],
  ])("%s is refused with a clear reason", (_, change, message) => {
    const r = build(row(change as Record<string, string>));
    expect(problems(change as Record<string, string>)).toContain(message);
    expect(r.rows[0].state).toBe("skipped");
    expect(r.hotels).toEqual([]);
  });

  test("forgiving about case and spaces, and makes a slug from the name", () => {
    const [h] = build(
      row({ slug: "", name: "Le Méridien Test", category: "5 Star", city: "Makkah", publish: "true" }),
    ).hotels;
    expect(h).toMatchObject({ slug: "le-meridien-test-makkah", category: "5-star", city: "makkah" });
  });

  test("the category may be left out: the stars decide, or it is to be confirmed", () => {
    const at = (change: Record<string, string>) => build(row({ category: "", ...change })).hotels[0].category;
    expect(at({ official_stars: "5" })).toBe("5-star");
    expect(at({ official_stars: "2" })).toBe("economy");
    expect(at({ official_stars: "", stars_source: "" })).toBe("unconfirmed");
    expect(at({ category: "confirm", official_stars: "", stars_source: "" })).toBe("unconfirmed");
  });

  test("a range in the distance columns", () => {
    const [h] = build(row({ dist1_value: "400-500", dist1_unit: "m", dist1_measure: "unspecified" })).hotels;
    expect(h.published[0]).toMatchObject({ value: 400, valueMax: 500 });
  });

  test("two rows with one slug: neither is published", () => {
    expect(build(row(), row({ name: "Other" })).hotels).toEqual([]);
  });

  test("a shifted row (unquoted comma) is refused", () => {
    const csv = toCsv(HOTEL_COLUMNS, [row({ notes: "" })]).trimEnd() + "a,b\r\n";
    expect(buildHotels(csv, { today: TODAY }).rows[0].problems.join()).toContain("more cells than columns");
  });

  test("header and encoding mistakes stop the build", () => {
    expect(() => buildHotels("publish;slug;name\n", { today: TODAY })).toThrow(/semicolons/);
    expect(() => buildHotels("publish,slug,nmae\n", { today: TODAY })).toThrow(
      /missing column.*name.*unknown column.*nmae/,
    );
    expect(() => decodeCsv(Buffer.from([0x4d, 0xe9, 0x72]))).toThrow(/not UTF-8/);
  });
});

describe("build", () => {
  test("demo rows: published hotels only, calculated fields added, staff notes left out", () => {
    const { hotels, rows } = demo();
    expect(rows.map((r) => r.problems).flat()).toEqual([]);
    expect(hotels.map((h) => h.slug)).toEqual([
      "demo-economy-madinah",
      "demo-four-madinah",
      "demo-economy-makkah",
      "demo-five-makkah",
      "demo-three-makkah",
    ]);
    expect(JSON.stringify(hotels)).not.toMatch(/demo-draft|INTERNAL|notes/);
    const five = hotels.find((h) => h.slug === "demo-five-makkah")!;
    expect(five).toMatchObject({
      nameAr: "فندق تجريبي",
      features: ["Haram view", "Family rooms"],
      distanceBand: "under-5",
    });
    expect(hotels.find((h) => h.slug === "demo-economy-makkah")).toMatchObject({
      street: "Demo Street, East",
      distanceBand: "15-plus",
    });
  });

  test("demo hotels can never reach the real data", () => {
    const r = buildHotels(DEMO, { today: TODAY });
    expect(r.hotels).toEqual([]);
    expect(formatReport(r.rows)).toContain("demo rows are for tests only");
  });

  test("conflicts: published vs calculated over 40%, and sources that disagree are reported, not blocked", () => {
    const far = { lat: "21.4100", lon: "39.8262" }; // about 1.4 km
    const ok = row({ ...far, dist1_value: "30", dist2_value: "1.4", dist2_unit: "km" });
    expect(build(ok).rows[0].conflicts).toEqual([]);
    const bad = build(row({ ...far, dist1_value: "30", dist2_value: "250" })).rows[0];
    expect(bad).toMatchObject({ state: "published", problems: [] });
    expect(bad.conflicts.join("\n")).toMatch(/250 m .* vs calculated 1390 m/);
    expect(bad.conflicts.join("\n")).toContain("sources disagree: 30 min walk");
    const none = Object.fromEntries(HOTEL_COLUMNS.filter((c) => c.startsWith("dist2_")).map((c) => [c, ""]));
    const picked = build(row({ ...far, ...none, dist1_value: "5" })).rows[0];
    expect(picked.state).toBe("published"); // far from our calculation: reported, not blocked
    expect(picked.conflicts.join("\n")).toMatch(/5 min walk .* vs calculated/);
  });

  test("report names photos left public for a hotel that is not published", () => {
    expect(formatReport([], ["old-hotel"])).toContain("old-hotel");
  });
});

describe("committed data", () => {
  // If this fails: run `npm run hotels:build` and commit src/data/hotels*.
  test("src/data matches hotels.csv and holds nothing unpublished", () => {
    const { hotels, rows } = loadHotels();
    expect(JSON.parse(fs.readFileSync(OUT_FILE, "utf8"))).toEqual(hotels);
    const slugs = hotels.map((h) => h.slug).sort();
    const files = fs.existsSync(OUT_DIR) ? fs.readdirSync(OUT_DIR) : [];
    expect(files.map((f) => path.basename(f, ".json")).sort()).toEqual(slugs);
    expect(publicImageFolders().filter((s) => !slugs.includes(s))).toEqual([]);
    expect(rows.filter((r) => r.state === "skipped").map((r) => r.slug)).toEqual([]);
    // Every photo file in public/ has a credit, and every credit has its files.
    expect(publicImageFolders().sort()).toEqual(Object.keys(readImages()).sort());
    expect(hotels.filter((h) => h.image).length).toBe(Object.keys(readImages()).length);
  });
});

describe("photo import", () => {
  let dir: string;
  const photo = (w: number, h: number) =>
    sharp({ create: { width: w, height: h, channels: 3, background: "#567" } })
      .jpeg()
      .toBuffer();
  const run = () =>
    importHotelImages({
      sourceDir: path.join(dir, "src"),
      outDir: path.join(dir, "public"),
      manifestPath: path.join(dir, "photo-credits.json"),
      publishedSlugs: new Set([
        "permission",
        "good",
        "small",
        "uncredited",
        "nourl",
        "ota",
        "google",
        "norow",
        "broken",
      ]),
    });
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "hotels-"));
    fs.mkdirSync(path.join(dir, "src", "images"), { recursive: true });
  });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  test("nothing to import is not an error", async () => {
    expect(await run()).toEqual({ imported: [], skipped: [] });
  });

  test("converts credited photos of published hotels and refuses everything else", async () => {
    const put = (f: string, b: Buffer | string) => fs.writeFileSync(path.join(dir, "src", "images", f), b);
    const big = await photo(1600, 1200);
    for (const s of [
      "good",
      "uncredited",
      "nourl",
      "ota",
      "google",
      "permission",
      "norow",
      "unpublished",
      "area-makkah",
    ])
      put(`${s}.jpg`, big);
    put("small.jpg", await photo(400, 300));
    put("broken.png", "not an image");
    put("good.gif", "x");
    const credit = (slug: string, o = {}) => ({
      slug,
      alt: "Front",
      credit: "Hotel",
      licence: "CC BY-SA 4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Front.jpg",
      ...o,
    });
    fs.writeFileSync(
      path.join(dir, "src", "images.csv"),
      toCsv(
        ["slug", "alt", "credit", "licence", "sourceUrl"],
        [
          ...["good", "small", "unpublished", "broken"].map((s) => credit(s)),
          credit("uncredited", { credit: "" }),
          credit("permission", { licence: "Used with permission" }),
          credit("area-makkah", { licence: "Unsplash License", sourceUrl: "https://unsplash.com/photos/x" }),
          credit("nourl", { sourceUrl: "" }),
          credit("ota", { sourceUrl: "https://cf.bstatic.com/images/hotel/x.jpg" }),
          credit("google", { sourceUrl: "https://www.google.com.pk/maps/place/x" }),
        ],
      ),
    );
    const r = await run();
    expect(r.imported).toEqual(["area-makkah", "good"]);
    const why = Object.fromEntries(r.skipped.map((s) => [s.file, s.reason]));
    expect(why["norow.jpg"]).toMatch(/no row in images.csv/);
    expect(why["uncredited.jpg"]).toMatch(/needs alt, credit, licence and sourceUrl/);
    expect(why["nourl.jpg"]).toMatch(/needs alt, credit, licence and sourceUrl/);
    expect(why["ota.jpg"]).toMatch(/must be the photo's page on commons/);
    expect(why["google.jpg"]).toMatch(/must be the photo's page on commons/);
    expect(why["permission.jpg"]).toMatch(/must be CC0, CC BY/);
    expect(why["unpublished.jpg"]).toMatch(/publish first/);
    expect(why["small.jpg"]).toMatch(/too small \(400x300\)/);
    expect(why["broken.png"]).toBe("not a valid image");
    expect(why["good.gif"]).toMatch(/use a JPG/);
    expect(fs.readdirSync(path.join(dir, "public"))).toEqual(["area-makkah", "good"]);
    // A general picture is recorded apart from hotel photos.
    const manifest = JSON.parse(fs.readFileSync(path.join(dir, "photo-credits.json"), "utf8"));
    expect([Object.keys(manifest.areas), Object.keys(manifest.hotels)]).toEqual([["area-makkah"], ["good"]]);
    const size = async (f: string) => {
      const m = await sharp(fs.readFileSync(path.join(dir, "public", "good", f))).metadata();
      return [m.width, m.height, m.format];
    };
    expect(await size("cover.webp")).toEqual([960, 600, "webp"]);
    expect(await size("thumb.webp")).toEqual([480, 300, "webp"]);
    expect(JSON.parse(fs.readFileSync(path.join(dir, "photo-credits.json"), "utf8")).hotels.good).toMatchObject({
      file: "/hotels/good/cover.webp",
      credit: "Hotel",
      licence: "CC BY-SA 4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Front.jpg",
    });
  });
});

describe("OpenStreetMap candidates", () => {
  test("always publish=FALSE, nearest first, unnamed places counted", () => {
    const { rows, unnamed } = toCandidates(
      [
        { type: "node", id: 1, lat: 21.4, lon: 39.87, tags: { name: "Far", stars: "3" } },
        { type: "way", id: 2, center: { lat: 21.4199, lon: 39.827 }, tags: { name: "فندق", "name:en": "Near" } },
        { type: "node", id: 3, lat: 21.42, lon: 39.82, tags: {} },
      ],
      "makkah",
    );
    expect(rows.map((r) => [r.name, r.publish, r.osm_id])).toEqual([
      ["Near", "FALSE", "way/2"],
      ["Far", "FALSE", "node/1"],
    ]);
    expect(rows[0].name_ar).toBe("فندق");
    expect(unnamed).toBe(1);
    expect(overpassQuery("madinah")).toContain('"tourism"="hotel"');
  });

  test("CSV survives commas, quotes and line breaks, and disarms spreadsheet formulas", () => {
    const csv = toCsv(
      ["a", "b"],
      [
        { a: 'x, "y"\nz', b: "=1+1" },
        { a: -5, b: undefined },
      ],
    );
    expect(parseCsvObjects(csv.replace(/^\uFEFF/, ""))).toEqual([
      { a: 'x, "y"\nz', b: "'=1+1" },
      { a: "-5", b: "" },
    ]);
  });
});
