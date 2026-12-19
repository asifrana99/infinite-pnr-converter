// The pre-publish check that runs at the start of `npm run build` (scripts/check-hotels.mts).
import { describe, expect, test } from "vitest";
import { breadcrumbLd, jsonLd } from "@/lib/site";
import type { PublicHotel } from "@/types/hotel";
import { checkPublished, type PublishCheck } from "../scripts/lib/hotel-check";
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
  verifiedBy: "Infinite Journey",
  verifiedAt: "2026-12-18",
  status: "active",
  straightLineMeters: null,
  estWalkMinutes: null,
  distanceBand: null,
  image: {
    file: "/hotels/test-makkah/cover.webp",
    thumb: "/hotels/test-makkah/thumb.webp",
    alt: "Front",
    credit: "Hotel",
    licence: "Permission",
    sourceUrl: "https://hotel.example/",
  },
};
const check = (change: object = {}, o: Partial<PublishCheck> = {}) => {
  const shipped = [{ ...HOTEL, ...change }];
  return checkPublished({
    shipped,
    built: shipped,
    rows: [],
    verifierName: "Ayesha Khan",
    photoFolders: ["test-makkah"],
    fileExists: () => true,
    ...o,
  });
};
const [distance] = HOTEL.published;
const photo = (change: object) => ({ image: { ...HOTEL.image, ...change } });

describe("pre-publish check", () => {
  test("a complete hotel passes, with or without a photo; an empty list needs no verifier", () => {
    expect(check()).toEqual([]);
    expect(check({ image: undefined }, { photoFolders: [] })).toEqual([]);
    expect(check({}, { shipped: [], built: [], photoFolders: [], verifierName: "" })).toEqual([]);
  });

  test.each([
    ["no distance", { published: [] }, "has no published distance"],
    ["no distance source", { published: [{ ...distance, sourceName: " " }] }, "distance 1 has no source"],
    ["no distance date", { published: [{ ...distance, retrievedAt: undefined }] }, "distance 1 has no date"],
    [
      "sources that disagree",
      { published: [distance, { ...distance, value: 1, unit: "km", sourceName: "Supplier" }] },
      "sources disagree: 250 m (Hotel) vs 1 km (Supplier)",
    ],
    ["no verifier", { verifiedBy: undefined }, "has no verifier"],
    ["no verification date", { verifiedAt: undefined }, "has no verifier"],
    ["no photo credit", photo({ credit: "" }), "photo has no credit"],
    ["no photo licence", photo({ licence: undefined }), "photo has no licence"],
    ["no photo source page", photo({ sourceUrl: "" }), "photo has no source page"],
    ["a booking-site photo", photo({ sourceUrl: "https://cf.bstatic.com/x.jpg" }), "is a booking site or Google"],
    ["a photo on another site", photo({ file: "https://hotel.example/x.jpg" }), "photo file"],
  ])("%s stops the build", (_, change, message) => {
    const problems = check(change);
    expect(problems.join("\n")).toContain(message);
    expect(problems.every((p) => p.startsWith("test-makkah: "))).toBe(true);
  });

  test("no verifier name, missing files, leftover photos and out-of-date data stop the build", () => {
    expect(check({}, { verifierName: " " }).join()).toContain("HOTEL_VERIFIER_NAME");
    expect(check({}, { fileExists: () => false })).toHaveLength(2);
    expect(check({}, { photoFolders: ["test-makkah", "old"] }).join()).toContain("public/hotels/old");
    expect(check({}, { built: [] }).join()).toContain("run npm run hotels:build");
  });

  test("a row marked TRUE that was skipped stops the build and says why", () => {
    const rows = loadHotels().rows.map((r) => ({ ...r, state: "skipped" as const }));
    const out = check({}, { rows: rows.filter((r) => r.slug === "raffles-makkah-palace") }).join("\n");
    expect(out).toMatch(/raffles-makkah-palace \(row \d+ of hotels.csv\): dist2_value: the two sources disagree/);
    expect(out).toContain("verified_by: a verifier must confirm the hotel first");
  });
});

test("the three known conflicts stay flagged drafts until a verifier decides", () => {
  const { rows } = loadHotels();
  for (const slug of ["raffles-makkah-palace", "le-meridien-towers-makkah", "pullman-zamzam-madina"]) {
    const r = rows.find((x) => x.slug === slug)!;
    if (r.state === "published") expect(r.conflicts.join()).not.toContain("sources disagree");
    else expect(r.conflicts.join(), slug).toContain("sources disagree");
  }
});

test("structured data cannot close its script element", () => {
  const out = jsonLd(breadcrumbLd([{ name: "</script><script>alert(1)</script>", path: "/" }]));
  expect(out).not.toContain("<");
  expect(JSON.parse(out).itemListElement[0].name).toContain("</script>");
});
