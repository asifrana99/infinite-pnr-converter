// The pre-publish check that runs at the start of `npm run build` (scripts/check-hotels.mts).
import { describe, expect, test } from "vitest";
import { DEFAULT_AGENCY } from "@/lib/agency/profile";
import { accessText, distanceCredit, distancesOf, distanceText, locationText } from "@/lib/hotels/labels";
import { hotelsWhatsappMessage } from "@/lib/hotels/share";
import { breadcrumbLd, jsonLd } from "@/lib/site";
import type { PublicHotel } from "@/types/hotel";
import { checkPublished, formatMissing, type PublishCheck } from "../scripts/lib/hotel-check";
import { HOTEL_COLUMNS, buildHotels, parseDistance } from "../scripts/lib/hotels";
import { loadHotels } from "../scripts/lib/hotel-files";

const HOTEL: PublicHotel = {
  slug: "test-makkah",
  name: "Test",
  city: "makkah",
  category: "5-star",
  officialStars: null,
  area: "Ajyad",
  published: [
    { value: 250, unit: "m", from: "haram", measure: "walking", sourceName: "Hotel", retrievedAt: "2026-12-17" },
  ],
  access: "walking",
  status: "active",
  straightLineMeters: null,
  estWalkMinutes: null,
  distanceBand: null,
  image: {
    file: "/hotels/test-makkah/cover.webp",
    thumb: "/hotels/test-makkah/thumb.webp",
    alt: "Front",
    credit: "Hotel",
    licence: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Test.jpg",
  },
};
const check = (change: object = {}, o: Partial<PublishCheck> = {}) => {
  const shipped = [{ ...HOTEL, ...change }];
  return checkPublished({
    shipped,
    built: shipped,
    rows: [],
    photoFolders: ["test-makkah"],
    fileExists: () => true,
    ...o,
  });
};
const [distance] = HOTEL.published;
const photo = (change: object) => ({ image: { ...HOTEL.image, ...change } });

describe("pre-publish check", () => {
  test("a complete hotel passes, with or without a photo", () => {
    expect(check()).toEqual([]);
    expect(check({ image: undefined }, { photoFolders: [] })).toEqual([]);
    expect(check({}, { shipped: [], built: [], photoFolders: [] })).toEqual([]);
    expect(check({ published: [] })).toEqual([]); // shown as "Distance: ask Infinite Journey"
    const own = { ...distance, sourceName: "Infinite Journey", retrievedAt: undefined };
    expect(check({ published: [own] })).toEqual([]);
  });

  test.each([
    ["no distance source", { published: [{ ...distance, sourceName: " " }] }, "distance 1 has no source"],
    ["no distance date", { published: [{ ...distance, retrievedAt: undefined }] }, "distance 1 has no date"],
    ["no photo credit", photo({ credit: "" }), "photo has no credit"],
    ["no photo licence", photo({ licence: undefined }), "photo has no licence"],
    ["no photo source page", photo({ sourceUrl: "" }), "photo has no source page"],
    [
      "a booking-site photo",
      photo({ sourceUrl: "https://cf.bstatic.com/x.jpg" }),
      "must be the photo's page on commons.wikimedia.org",
    ],
    ["an Unsplash photo of a hotel", photo({ sourceUrl: "https://unsplash.com/photos/x" }), "commons.wikimedia.org"],
    ["a photo with no free licence", photo({ licence: "Used with permission" }), "must be CC0"],
    ["a non-commercial licence", photo({ licence: "CC BY-NC 4.0" }), "must be CC0"],
    ["a photo on another site", photo({ file: "https://hotel.example/x.jpg" }), "photo file"],
  ])("%s stops the build", (_, change, message) => {
    const problems = check(change);
    expect(problems.join("\n")).toContain(message);
    expect(problems.every((p) => p.startsWith("test-makkah: "))).toBe(true);
  });

  test("missing files, leftover photos and out-of-date data stop the build", () => {
    expect(check({}, { fileExists: () => false })).toHaveLength(2);
    expect(check({}, { photoFolders: ["test-makkah", "old"] }).join()).toContain("public/hotels/old");
    expect(check({}, { built: [] }).join()).toContain("run npm run hotels:build");
  });

  test("a row marked TRUE that was skipped stops the build and says why", () => {
    const { rows } = buildHotels([HOTEL_COLUMNS.join(","), "TRUE,Blue Tower"].join("\n"), { today: "2026-12-19" });
    expect(check({}, { rows }).join("\n")).toContain("blue-tower (row 2 of hotels.csv): city: is missing");
  });
});

test("distances that disagree are both shown with their sources, and reported to staff", () => {
  const { rows, hotels } = loadHotels();
  for (const slug of ["raffles-makkah-palace", "le-meridien-towers-makkah", "pullman-zamzam-madina"]) {
    const r = rows.find((x) => x.slug === slug)!;
    expect(r, slug).toMatchObject({ state: "published", problems: [] });
    expect(r.conflicts.join(), slug).toContain("sources disagree");
  }
  const raffles = hotels.find((h) => h.slug === "raffles-makkah-palace")!;
  expect(distancesOf(raffles)).toEqual([
    { text: "229 m from Ajyad Gate", credit: "As listed by Booking.com, 17 Dec 2026" },
    { text: "50 m from Masjid al-Haram", credit: "As listed by Wego, 17 Dec 2026" },
  ]);
});

test("structured data cannot close its script element", () => {
  const out = jsonLd(breadcrumbLd([{ name: "</script><script>alert(1)</script>", path: "/" }]));
  expect(out).not.toContain("<");
  expect(JSON.parse(out).itemListElement[0].name).toContain("</script>");
});

describe("adding a hotel by pasting a short row", () => {
  const add = (...lines: string[]) =>
    buildHotels([HOTEL_COLUMNS.join(","), ...lines].join("\n"), { today: "2026-12-19" });

  test("the short form is enough; the distance is credited to us", () => {
    const { hotels, rows } = add("TRUE,Blue Tower,Makkah,3 STAR,Misfalah,750-800 m,walking");
    expect(rows[0].problems).toEqual([]);
    expect(hotels[0]).toMatchObject({
      slug: "blue-tower-makkah",
      category: "3-star",
      officialStars: null,
      access: "walking",
      published: [{ value: 750, valueMax: 800, unit: "m", from: "haram", sourceName: "Infinite Journey" }],
    });
    expect(distanceText(hotels[0].published[0], "makkah")).toBe("750–800 m from Masjid al-Haram");
    expect(distanceCredit(hotels[0].published[0])).toBe("Distance as provided by Infinite Journey");
    expect(distanceCredit({ ...hotels[0].published[0], retrievedAt: "2026-12-19" })).toBe(
      "Distance as provided by Infinite Journey, 19 Dec 2026",
    );
  });

  test("name and city are enough", () => {
    const { hotels, rows } = add("TRUE,Blue Tower,makkah");
    expect(rows[0].problems).toEqual([]);
    expect(hotels[0]).toMatchObject({ slug: "blue-tower-makkah", category: "unconfirmed", published: [] });
    expect(locationText(hotels[0])).toBe("Makkah");
    expect(hotelsWhatsappMessage("makkah", hotels, DEFAULT_AGENCY)).toContain(
      "*Blue Tower* (Category to be confirmed)\nMakkah\nDistance: ask Infinite Journey\n",
    );
    expect(hotelsWhatsappMessage("makkah", hotels, { ...DEFAULT_AGENCY, name: "" })).toContain("Distance: ask us");
    expect(add("TRUE,Blue Tower").rows[0].problems).toEqual(["city: is missing"]);
  });

  test("distance and access may be unknown, and are never guessed", () => {
    const [h] = add("TRUE,Blue Tower,madinah,economy,Bilal Masjid,not listed").hotels;
    expect(h).toMatchObject({ published: [], distanceBand: null, straightLineMeters: null });
    expect(h.access).toBeUndefined();
    expect(distancesOf(h)).toEqual([]);
    expect(accessText(h)).toBeNull();
    expect(accessText({ ...h, shuttle: { available: true } })).toBe("Shuttle service");
    const message = hotelsWhatsappMessage("madinah", [h], DEFAULT_AGENCY);
    expect(message).toContain("Distance: ask Infinite Journey");
    expect(message).not.toMatch(/undefined|null/);
  });

  test("ways to write a distance", () => {
    expect(parseDistance("1,200 m")).toEqual({ value: 1200, unit: "m" });
    expect(parseDistance("1.2km")).toEqual({ value: 1.2, unit: "km" });
    expect(parseDistance("7 min walk")).toEqual({ value: 7, unit: "min-walk" });
    expect(parseDistance("near haram")).toBeNull();
    expect(add("TRUE,A,makkah,economy,Misfalah,near haram").rows[0].problems.join()).toContain("must look like 600 m");
    expect(add("TRUE,A,makkah,economy,Misfalah,800-750 m").rows[0].problems.join()).toContain("distance: write the");
  });

  test("missing fields are listed in the staff's own words", () => {
    const { rows } = add("TRUE,Good,makkah,economy,Misfalah,600 m,walking", "FALSE,Half,,,,600 m", "TRUE,Short,makkah");
    const text = formatMissing(rows);
    expect(text).toContain("row 2 Good: street, official_stars, lat/lon, photo");
    expect(text).toContain("row 3 Half: city: is missing");
    expect(text).toContain("row 4 Short: category, area, distance, access,");
  });

  test.each(["SAR 450", "Rs. 12,000", "price 300", "450 riyals", "PKR1200"])(
    "a price (%s) stops the build",
    (price) => {
      const { rows } = add(`FALSE,Cheap,makkah,economy,Misfalah,600 m,walking,,"note ${price}"`);
      expect(check({}, { rows }).join()).toContain("contains a price");
    },
  );
});

describe("the published list", () => {
  const { rows, hotels } = loadHotels();
  const names = (city: string, category: string) =>
    hotels.filter((h) => h.city === city && h.category === category).map((h) => h.name);

  test("every row is live, every distance has a source, and there are no prices or duplicates", () => {
    expect(rows.filter((r) => r.price)).toEqual([]);
    expect(rows.filter((r) => r.state === "skipped")).toEqual([]);
    expect(hotels.every((h) => h.published.every((d) => d.sourceName))).toBe(true);
    for (const brand of [/^voco/i, /andalusia/i, /^novotel/i, /kiswah/i])
      expect(hotels.filter((h) => brand.test(h.name)).length, String(brand)).toBe(1);
    // Our own sheet wins for the duplicates.
    expect(hotels.find((h) => h.slug === "novotel-madinah")).toMatchObject({
      category: "4-star",
      published: [{ value: 100, valueMax: 150, sourceName: "Infinite Journey", retrievedAt: "2026-12-19" }],
    });
  });

  test("5 Star is filled in both cities", () => {
    for (const name of [
      "Makkah Clock Royal Tower",
      "Jumeirah",
      "Dar Al Tawhid",
      "Swissôtel Al Maqam",
      "Address Jabal Omar",
      "Raffles",
      "Pullman ZamZam",
      "Al Safwah",
      "Elaf Kinda",
    ])
      expect(names("makkah", "5-star").join(), name).toContain(name);
    for (const name of ["Dallah Taibah", "Mövenpick", "Sofitel Shahd", "Dar Al Taqwa", "Pullman ZamZam"])
      expect(names("madinah", "5-star").join(), name).toContain(name);
  });

  test("ratings that differ are marked, in the higher category", () => {
    const differ = Object.fromEntries(hotels.filter((h) => h.starsDiffer).map((h) => [h.slug, h.category]));
    expect(differ).toMatchObject({
      "elaf-kinda-hotel-makkah": "5-star",
      "dallah-taibah-madinah": "5-star",
      "doubletree-by-hilton-jabal-omar-makkah": "5-star",
      "emaar-andalusia-makkah": "3-star",
    });
  });
});
