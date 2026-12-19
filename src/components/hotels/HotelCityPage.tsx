import { Suspense } from "react";
import Link from "next/link";
import { PageHero } from "@/components/layout/PageHero";
import { CONTACT } from "@/lib/content/contact";
import { hotelsIn } from "@/lib/hotels/data";
import { CITY } from "@/lib/hotels/labels";
import type { HotelCity } from "@/types/hotel";
import { HotelFinder, HotelFinderView } from "./HotelFinder";
import { HotelNotice } from "./HotelNotice";

export async function HotelCityPage({ city }: { city: HotelCity }) {
  const { name, mosque, path } = CITY[city];
  const { hotels, demo } = await hotelsIn(city);
  return (
    <>
      <PageHero
        title={`${name} hotels`}
        crumbs={[
          { name: "Home", path: "/" },
          { name: "Hotels", path: "/hotels" },
          { name, path },
        ]}
        intro={
          hotels.length
            ? `${hotels.length} ${hotels.length === 1 ? "hotel" : "hotels"} near ${mosque}. Choose one or more categories, then narrow by distance and access.`
            : `Hotels near ${mosque}, by category, distance and access.`
        }
      />
      <main id="main" className="mx-auto w-full max-w-site flex-1 px-4 py-8 sm:px-6">
        {demo && (
          <p className="mb-5 rounded-lg border border-brand/30 bg-brand-50 px-4 py-3 text-sm text-navy">
            <strong>Local demo data.</strong> Hotels marked DEMO are invented and never appear on the live site.
          </p>
        )}
        {hotels.length ? (
          // The fallback is the whole unfiltered finder, so the page's HTML already lists the first hotels.
          <Suspense fallback={<HotelFinderView city={city} hotels={hotels} query="" />}>
            <HotelFinder city={city} hotels={hotels} />
          </Suspense>
        ) : (
          <section className="rounded-2xl border bg-white px-6 py-12 text-center shadow-sm">
            <h2 className="text-xl font-semibold text-navy">No published hotels yet</h2>
            <p className="mx-auto mt-2 max-w-xl text-slate-700">
              {name} hotels will appear here as soon as they are published. For hotel options now, contact Infinite
              Journey.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <a
                href={`https://wa.me/${CONTACT.whatsapp}`}
                className="inline-flex h-11 items-center rounded-lg bg-navy px-5 text-sm font-medium text-white outline-none hover:bg-navy-700 focus-visible:ring-3 focus-visible:ring-brand/40"
              >
                WhatsApp {CONTACT.phoneDisplay}
              </a>
              <Link
                href="/contact"
                className="inline-flex h-11 items-center rounded-lg border bg-white px-5 text-sm font-medium text-navy outline-none hover:bg-brand-50 focus-visible:ring-3 focus-visible:ring-brand/40"
              >
                Contact page
              </Link>
            </div>
          </section>
        )}
        <section
          aria-labelledby={`distances-${city}`}
          className="mt-10 rounded-xl border bg-white p-4 text-sm text-slate-700"
        >
          <h2 id={`distances-${city}`} className="font-semibold text-navy">
            How distances work
          </h2>
          <p className="mt-2">
            Every distance is shown as its source gave it, with the source and date. Some come from Infinite
            Journey&apos;s own hotel list, others from hotel groups, suppliers and public listings. When two sources
            differ, both are shown. Sources measure in different ways: some to the nearest gate, some along the street,
            some in a straight line.
          </p>
          <p className="mt-2">
            When a hotel&apos;s map position is known, we also calculate a straight-line distance{" "}
            {city === "madinah"
              ? `to the centre of ${mosque}, not to its nearest gate`
              : `to the Kaaba, not to the nearest gate of ${mosque}`}
            . The walk is longer than the straight line. Times marked “est.” are our own estimate, at a slow pace for
            crowds. Reference points ©{" "}
            <a href="https://www.openstreetmap.org/copyright" className="text-brand underline underline-offset-4">
              OpenStreetMap contributors
            </a>{" "}
            (ODbL).
          </p>
        </section>
        <HotelNotice />
      </main>
    </>
  );
}
