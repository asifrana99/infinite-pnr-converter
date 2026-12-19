import type { Metadata } from "next";
import { hotelsOpenGraph } from "@/lib/site";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HotelNotice } from "@/components/hotels/HotelNotice";
import { PhotoCredit } from "@/components/hotels/HotelPhoto";
import { PageHero } from "@/components/layout/PageHero";
import { hotelsIn } from "@/lib/hotels/data";
import { CATEGORIES, CITY } from "@/lib/hotels/labels";
import type { HotelImage } from "@/types/hotel";
import credits from "../../../data/hotels/photo-credits.json";

export const metadata: Metadata = {
  title: "Makkah and Madinah Hotels for Umrah Agents – Infinite Journey",
  description:
    "A hotel finder for Umrah agents: Makkah and Madinah hotels by star category, with distances, sources, and walking or shuttle access.",
  alternates: { canonical: "/hotels" },
  openGraph: hotelsOpenGraph("/hotels"),
};

/** General pictures of the two cities; never a hotel's photo. */
const AREA: Record<string, HotelImage | undefined> = credits.areas;

export default async function HotelsPage() {
  const cities = await Promise.all(
    (["makkah", "madinah"] as const).map(async (id) => ({
      id,
      ...CITY[id],
      photo: AREA[`area-${id}`],
      count: (await hotelsIn(id)).hotels.length,
    })),
  );
  return (
    <>
      <PageHero
        title="Makkah and Madinah hotels"
        crumbs={[
          { name: "Home", path: "/" },
          { name: "Hotels", path: "/hotels" },
        ]}
        intro="Pick a city and the categories your client wants, and compare distance, access and location on one screen."
      />
      <main id="main" className="mx-auto w-full max-w-site flex-1 px-4 py-8 sm:px-6">
        <h2 className="sr-only">Choose a city</h2>
        <ul className="grid gap-4 md:grid-cols-2">
          {cities.map((c) => (
            <li key={c.id} className="flex flex-col">
              {c.photo && (
                <figure className="mb-3">
                  {/* eslint-disable-next-line @next/next/no-img-element -- already resized, self-hosted WebP */}
                  <img
                    src={c.photo.file}
                    srcSet={`${c.photo.thumb} 480w, ${c.photo.file} 960w`}
                    sizes="(min-width: 768px) 50vw, 100vw"
                    alt={c.photo.alt}
                    width={960}
                    height={600}
                    className="aspect-[2/1] w-full rounded-2xl object-cover"
                  />
                  <figcaption className="mt-1 text-xs break-words text-slate-600">
                    <PhotoCredit image={c.photo} />
                  </figcaption>
                </figure>
              )}
              <Link
                href={c.path}
                className="group flex flex-1 items-center justify-between gap-4 rounded-2xl border bg-white p-6 shadow-sm outline-none hover:border-brand hover:shadow-md focus-visible:ring-3 focus-visible:ring-brand/40 sm:p-8"
              >
                <span>
                  <span className="block text-2xl font-semibold text-navy">{c.name}</span>
                  <span className="mt-1 block text-slate-700">Hotels near {c.mosque}</span>
                  <span className="mt-3 block text-sm font-medium text-brand">
                    {c.count === 0 ? "No published hotels yet" : `${c.count} ${c.count === 1 ? "hotel" : "hotels"}`}
                  </span>
                </span>
                <ArrowRight
                  className="size-6 shrink-0 text-brand transition-transform group-hover:translate-x-1"
                  aria-hidden
                />
              </Link>
            </li>
          ))}
        </ul>
        <section aria-labelledby="categories-title" className="mt-10">
          <h2 id="categories-title" className="text-xl font-semibold text-navy">
            How hotels are grouped
          </h2>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {CATEGORIES.map((c) => (
              <div key={c.id} className="min-w-0 rounded-xl border bg-white p-4 break-words">
                <dt className="font-semibold text-navy">{c.label}</dt>
                <dd className="mt-1 text-sm text-slate-700">{c.help}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-sm text-slate-700">Each hotel is in one category only.</p>
        </section>
        <HotelNotice />
      </main>
    </>
  );
}
