/**
 * Public site URL for canonical links, sitemap and JSON-LD. Set NEXT_PUBLIC_SITE_URL in production;
 * the fallback is the planned sub-domain (build plan §18: the owner still has to confirm it).
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://pnr.infinitejourney.com.pk").replace(/\/$/, "");
export const SITE_NAME = "Infinite Journey PNR Converter";

export const absoluteUrl = (path: string) => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;

export const airlinePath = (iata: string) => `/airline/${iata.toLowerCase()}`;
export const airportPath = (iata: string) => `/airport/${iata.toLowerCase()}`;
export const countryPath = (slug: string) => `/country/${slug}`;
export const hotelPath = (slug: string) => `/hotel/${slug}`;

/** Share tags of the hotel pages. The image is named here because a page's own openGraph replaces an inherited one. */
export const hotelsOpenGraph = (url: string) => ({
  type: "website" as const,
  siteName: "Infinite Journey",
  locale: "en_PK",
  url,
  images: [
    {
      url: "/hotels/opengraph-image",
      width: 1200,
      height: 630,
      alt: "Infinite Journey: Makkah and Madinah hotels for Umrah agents",
    },
  ],
});

/** JSON-LD as a string that is safe inside a <script> element ("<" escaped). */
export const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: absoluteUrl(it.path),
    })),
  };
}
