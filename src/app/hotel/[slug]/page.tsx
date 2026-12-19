import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/directory/JsonLd";
import { BackToFinder } from "@/components/hotels/BackToFinder";
import { HotelBadges } from "@/components/hotels/HotelCard";
import { HotelNotice } from "@/components/hotels/HotelNotice";
import { HotelPhoto } from "@/components/hotels/HotelPhoto";
import { HotelShare } from "@/components/hotels/HotelShare";
import { ShortlistToggle } from "@/components/hotels/ShortlistToggle";
import { PageHero } from "@/components/layout/PageHero";
import { allHotels, findHotel } from "@/lib/hotels/data";
import {
  accessText,
  askDistance,
  calculatedText,
  categoryLabel,
  CITY,
  distanceCredit,
  distancesOf,
  distanceText,
  locationText,
  measureText,
  shuttleText,
  STARS_DIFFER,
} from "@/lib/hotels/labels";
import { absoluteUrl, hotelPath, hotelsOpenGraph } from "@/lib/site";

/** Cache Components needs at least one page; "unavailable" is the 404 that src/proxy.ts sends unknown hotels to. */
export async function generateStaticParams() {
  const { hotels } = await allHotels();
  return [...hotels.map((h) => ({ slug: h.slug })), { slug: "unavailable" }];
}

export async function generateMetadata({ params }: PageProps<"/hotel/[slug]">): Promise<Metadata> {
  const h = await findHotel((await params).slug);
  if (!h) return { title: "Hotel not available – Infinite Journey", robots: { index: false } };
  const [d] = distancesOf(h);
  const title = `${h.name}: distance and access – Infinite Journey`;
  const description = `${h.name}, ${h.category === "unconfirmed" ? "" : `${categoryLabel(h.category)} `}hotel in ${locationText(h)}. ${d ? `${d.text}, ${d.credit.replace(/^Distance as|^As/, "as")}` : askDistance()}.`;
  return {
    title,
    description,
    alternates: { canonical: hotelPath(h.slug) },
    openGraph: {
      ...hotelsOpenGraph(hotelPath(h.slug)),
      title,
      description,
      ...(h.image ? { images: [{ url: h.image.file, width: 960, height: 600, alt: h.image.alt }] } : {}),
    },
  };
}

const link = "text-brand underline underline-offset-4";
const outside = { target: "_blank", rel: "noopener noreferrer nofollow", className: link } as const;
const card = "rounded-xl border bg-white shadow-sm";

export default async function HotelPage({ params }: PageProps<"/hotel/[slug]">) {
  const h = await findHotel((await params).slug);
  if (!h) notFound();
  const { name: city, mosque, path } = CITY[h.city];
  const calculated = calculatedText(h);
  const facts: [string, React.ReactNode][] = [
    ["City", city],
    ["Category", categoryLabel(h.category)],
    [
      "Star rating",
      h.officialStars === null
        ? "Not listed"
        : `${h.officialStars} star, as listed by ${h.starsSource}${h.starsDiffer ? `. ${STARS_DIFFER}.` : ""}`,
    ],
    ["Area", h.area ?? "Not listed"],
    ["Street", h.street ?? "Not listed"],
    ...(h.addressNote ? ([["Address note", h.addressNote]] as [string, string][]) : []),
    [`Getting to ${mosque}`, accessText(h) ?? "Not listed"],
    ["Shuttle", shuttleText(h) ?? (h.shuttle?.available ? "Available, details not listed" : "Not listed")],
    ["Nearest gate", h.nearestGate ?? "Not listed"],
  ];
  if (h.features?.length) facts.push(["Features", h.features.join(", ")]);
  if (h.website)
    facts.push([
      "Hotel website",
      <a key="w" href={h.website} {...outside}>
        {new URL(h.website).hostname.replace(/^www\./, "")}
      </a>,
    ]);
  if (h.lat !== undefined && h.lon !== undefined)
    facts.push([
      "Map",
      <a
        key="m"
        href={`https://www.openstreetmap.org/?mlat=${h.lat}&mlon=${h.lon}#map=17/${h.lat}/${h.lon}`}
        {...outside}
      >
        Open in maps
      </a>,
    ]);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Hotel",
          name: h.name,
          ...(h.nameAr ? { alternateName: h.nameAr } : {}),
          url: absoluteUrl(hotelPath(h.slug)),
          address: {
            "@type": "PostalAddress",
            ...(h.street ? { streetAddress: h.street } : {}),
            addressLocality: city,
            addressCountry: "SA",
          },
          ...(h.lat !== undefined && h.lon !== undefined
            ? { geo: { "@type": "GeoCoordinates", latitude: h.lat, longitude: h.lon } }
            : {}),
          ...(h.image ? { image: absoluteUrl(h.image.file) } : {}),
          ...(h.officialStars === null || h.starsDiffer
            ? {}
            : { starRating: { "@type": "Rating", ratingValue: h.officialStars } }),
          ...(h.website ? { sameAs: h.website } : {}),
        }}
      />
      <PageHero
        title={h.name}
        crumbs={[
          { name: "Home", path: "/" },
          { name: "Hotels", path: "/hotels" },
          { name: city, path },
          { name: h.name, path: hotelPath(h.slug) },
        ]}
        intro={locationText(h)}
      >
        {h.nameAr && (
          <p lang="ar" dir="rtl" className="mt-2 text-left text-lg text-blue-100">
            {h.nameAr}
          </p>
        )}
      </PageHero>
      <main id="main" className="mx-auto w-full max-w-site flex-1 px-4 py-6 sm:px-6">
        <BackToFinder city={h.city} />
        {h.slug.startsWith("demo-") && (
          <p className="mt-2 rounded-lg border border-brand/30 bg-brand-50 px-4 py-3 text-sm text-navy">
            <strong>Local demo data.</strong> This hotel is invented and never appears on the live site.
          </p>
        )}
        <div className="mt-3 grid items-start gap-6 lg:grid-cols-2">
          <div className={`${card} overflow-hidden`}>
            <HotelPhoto hotel={h} page />
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3">
              <HotelBadges hotel={h} />
              <ShortlistToggle hotel={h} />
            </div>
          </div>
          <section aria-labelledby={`distance-${h.slug}`} className={`${card} min-w-0 p-4 sm:p-5`}>
            <h2 id={`distance-${h.slug}`} className="text-lg font-semibold text-navy">
              Distance from {mosque}
            </h2>
            {h.published.length === 0 && (
              <p className="mt-3 rounded-lg bg-brand-50 px-4 py-3 text-base font-semibold text-navy">{askDistance()}</p>
            )}
            <ul className="mt-3 space-y-3">
              {h.published.map((d, i) => (
                <li key={i} className="rounded-lg bg-brand-50 px-4 py-3 text-sm break-words">
                  <p className="text-base font-semibold text-navy">{distanceText(d, h.city)}</p>
                  <p className="mt-0.5 text-slate-700">{distanceCredit(d)}</p>
                  <p className="text-slate-700">How it was measured: {measureText(d)}</p>
                  {d.sourceUrl && (
                    <a href={d.sourceUrl} {...outside}>
                      Source page
                    </a>
                  )}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-slate-700">
              {calculated ? (
                <>
                  <span className="font-medium text-navy">{calculated}.</span> Our own measurement, for comparing
                  hotels; the walk is longer.
                </>
              ) : (
                "Calculated straight-line distance: not available, because the hotel's map position is not listed."
              )}
            </p>
          </section>
        </div>
        <section aria-labelledby={`details-${h.slug}`} className="mt-6">
          <h2 id={`details-${h.slug}`} className="text-lg font-semibold text-navy">
            Hotel details
          </h2>
          <dl className={`${card} mt-3 divide-y`}>
            {facts.map(([k, v]) => (
              <div key={k} className="grid gap-x-3 px-4 py-3 text-sm sm:grid-cols-[14rem_1fr]">
                <dt className="font-medium text-slate-600">{k}</dt>
                <dd className="min-w-0 break-words text-slate-900">{v}</dd>
              </div>
            ))}
          </dl>
          {h.detailsSource && (
            <p className="mt-2 text-xs text-slate-600">
              Street, gate, shuttle and walking time, where listed, come from: {h.detailsSource}.
            </p>
          )}
        </section>
        <section aria-labelledby={`share-${h.slug}`} className="mt-6">
          <h2 id={`share-${h.slug}`} className="text-lg font-semibold text-navy">
            Send this hotel to your client
          </h2>
          <p className="mt-1 mb-3 text-sm text-slate-700">
            To send several hotels together, add them to the shortlist and share it from the {city} list.
          </p>
          <HotelShare city={h.city} hotels={[h]} />
        </section>
        <HotelNotice />
      </main>
    </>
  );
}
