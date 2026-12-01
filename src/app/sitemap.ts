import type { MetadataRoute } from "next";
import { airlineCodes } from "@/lib/aviation/airlines";
import { majorAirports } from "@/lib/aviation/airports-directory";
import { allCountries } from "@/lib/aviation/countries";
import { absoluteUrl, airlinePath, airportPath, countryPath } from "@/lib/site";
import meta from "@/data/meta.json";

/** Every crawlable page: home, directories, airline, major-airport and country pages. */
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = meta.generatedAt;
  const entry = (path: string, priority: number): MetadataRoute.Sitemap[number] => ({
    url: absoluteUrl(path),
    lastModified,
    changeFrequency: "monthly",
    priority,
  });
  return [
    entry("/", 1),
    entry("/airlines", 0.8),
    entry("/airports", 0.8),
    entry("/help", 0.6),
    entry("/about", 0.4),
    entry("/contact", 0.4),
    entry("/privacy-policy", 0.2),
    entry("/terms", 0.2),
    ...airlineCodes().map((c) => entry(airlinePath(c), 0.5)),
    ...majorAirports().map((a) => entry(airportPath(a.iata), 0.5)),
    ...allCountries().map((c) => entry(countryPath(c.slug), 0.4)),
  ];
}
