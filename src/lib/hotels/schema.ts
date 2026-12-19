import type { Hotel } from "../../types/hotel";
import { z } from "../zod";
import { haversineMeters } from "./distance";
import { MAX_KM_FROM_MOSQUE, OWN_SOURCE, REFERENCE } from "./reference";

const text = (max: number) => z.string().trim().min(1).max(max);
const link = z.url({ protocol: /^https?$/, error: "must be a full web address starting with https://" });
const day = z.iso.date({ error: "must be a real date written as YYYY-MM-DD" });

export const HOTEL_CITIES = ["makkah", "madinah"] as const;
/** General pictures such as the Haram skyline. They are never shown as a hotel's photo. */
export const AREA_PHOTOS = ["area-makkah", "area-madinah"] as const;
export const HOTEL_CATEGORIES = ["economy", "3-star", "4-star", "5-star", "unconfirmed"] as const;

export const publishedDistanceSchema = z
  .object({
    value: z.number().positive(),
    valueMax: z.number().positive().optional(),
    unit: z.enum(["m", "km", "min-walk"]),
    from: z.enum(["haram", "nabawi", "gate"]),
    gateName: text(120).optional(),
    measure: z.enum(["straight-line", "walking", "unspecified"]),
    sourceName: text(120),
    sourceUrl: link.optional(),
    retrievedAt: day.optional(),
  })
  .superRefine((d, ctx) => {
    const max = { m: 30_000, km: 30, "min-walk": 180 }[d.unit];
    if (!d.retrievedAt && d.sourceName !== OWN_SOURCE)
      ctx.addIssue({ code: "custom", path: ["retrievedAt"], message: "is missing" });
    if (d.valueMax !== undefined && (d.valueMax <= d.value || d.unit === "min-walk"))
      ctx.addIssue({
        code: "custom",
        path: ["value"],
        message: d.unit === "min-walk" ? "use one number for a walking time" : "write the smaller number first",
      });
    if ((d.valueMax ?? d.value) > max)
      ctx.addIssue({ code: "custom", path: ["value"], message: `${d.value} ${d.unit} is too far to be right` });
    if (d.unit === "min-walk" && d.measure === "straight-line")
      ctx.addIssue({ code: "custom", path: ["measure"], message: "a walking time cannot be straight-line" });
  });

/** A hotel that is complete enough to publish. Drafts are checked against it too, as a to-do list. */
export const hotelSchema = z
  .object({
    slug: z
      .string()
      .max(80)
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "use small letters, digits and single hyphens only")
      .refine((s) => ![...HOTEL_CITIES, ...AREA_PHOTOS, "unavailable"].includes(s), "is reserved"),
    name: text(120),
    nameAr: text(120).optional(),
    city: z.enum(HOTEL_CITIES),
    category: z.enum(HOTEL_CATEGORIES),
    officialStars: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]).nullable(),
    starsSource: text(120).optional(),
    starsDiffer: z.literal(true).optional(),
    area: text(80).optional(),
    street: text(120).optional(),
    addressNote: text(300).optional(),
    lat: z.number().min(-90).max(90).optional(),
    lon: z.number().min(-180).max(180).optional(),
    published: z.array(publishedDistanceSchema),
    access: z.enum(["walking", "walking-shuttle", "shuttle-only"]).optional(),
    walkMinutesPublished: z.number().int().min(1).max(180).optional(),
    shuttle: z
      .object({
        available: z.boolean(),
        frequency: text(120).optional(),
        hours: text(120).optional(),
        free: z.boolean().optional(),
        note: text(300).optional(),
      })
      .optional(),
    nearestGate: text(120).optional(),
    detailsSource: text(160).optional(),
    features: z.array(text(40)).max(20).optional(),
    website: link.optional(),
    status: z.enum(["active", "closed", "renovating"]),
  })
  .superRefine((h, ctx) => {
    const issue = (path: (string | number)[], message: string) => ctx.addIssue({ code: "custom", path, message });
    if ((h.lat === undefined) !== (h.lon === undefined))
      issue([h.lat === undefined ? "lat" : "lon"], "latitude and longitude must be given together");
    else if (h.lat !== undefined && h.lon !== undefined) {
      const km = haversineMeters({ lat: h.lat, lon: h.lon }, REFERENCE[h.city]) / 1000;
      if (km > MAX_KM_FROM_MOSQUE)
        issue(["lat"], `is ${Math.round(km)} km from ${REFERENCE[h.city].name}; check latitude, longitude and city`);
    }
    // Economy is 1 and 2 star hotels, plus unrated budget hotels chosen by staff (owner's decision, Dec 2026).
    if (h.officialStars !== null && h.officialStars <= 2 !== (h.category === "economy"))
      issue(
        ["category"],
        h.officialStars <= 2
          ? `a ${h.officialStars} star hotel belongs in economy`
          : `economy is for 1 and 2 star or unrated hotels, not ${h.officialStars} star`,
      );
    if (h.officialStars !== null && !h.starsSource) issue(["starsSource"], "say who published the star rating");
    if (h.starsDiffer && h.officialStars === null) issue(["starsDiffer"], "needs the higher rating in official_stars");
    h.published.forEach((d, i) => {
      if (d.from === (h.city === "makkah" ? "nabawi" : "haram"))
        issue(["published", i, "from"], `"${d.from}" is in the other city`);
    });
    if (h.access && h.access !== "walking" && h.shuttle?.available === false)
      issue(["shuttle", "available"], `is FALSE but access is "${h.access}"`);
    if ((h.street || h.nearestGate || h.shuttle || h.walkMinutesPublished !== undefined) && !h.detailsSource)
      issue(["detailsSource"], "say where the street, gate, shuttle or walking time comes from");
  }) satisfies z.ZodType<Hotel>;

/**
 * Free photos only. A hotel's photo must be a Wikimedia Commons file under one of these licences; general pictures of
 * an area may also come from Unsplash or Pexels. Booking sites and Google can therefore never be a source.
 */
export const FREE_LICENCE = /^(CC0( 1\.0)?|CC BY(-SA)? [1-4]\.\d|Public domain)$/;
const from = (hosts: string[]) => (u: string) =>
  URL.canParse(u) && hosts.includes(new URL(u).hostname.replace(/^www\./, ""));
const photo = {
  file: z.string().regex(/^\/hotels\/[a-z0-9-]+\/cover\.webp$/),
  thumb: z.string().regex(/^\/hotels\/[a-z0-9-]+\/thumb\.webp$/),
  alt: text(200),
  credit: text(200),
};
export const hotelImageSchema = z.object({
  ...photo,
  licence: z.string().regex(FREE_LICENCE, "must be CC0, CC BY, CC BY-SA (with its version) or Public domain"),
  sourceUrl: link.refine(from(["commons.wikimedia.org"]), "must be the photo's page on commons.wikimedia.org"),
});
export const areaImageSchema = z.object({
  ...photo,
  licence: z
    .string()
    .regex(
      new RegExp(`${FREE_LICENCE.source}|^(Unsplash|Pexels) License$`),
      "must be CC0, CC BY, CC BY-SA, Public domain, Unsplash License or Pexels License",
    ),
  sourceUrl: link.refine(
    from(["commons.wikimedia.org", "unsplash.com", "pexels.com"]),
    "must be the photo's page on commons.wikimedia.org, unsplash.com or pexels.com",
  ),
});
