import type { Metadata } from "next";
import { allAirlines } from "@/lib/aviation/airlines";
import { allCountries } from "@/lib/aviation/countries";
import meta from "@/data/meta.json";
import { AirlineDirectory } from "@/components/airlines/AirlineDirectory";
import { BrowseByCountry } from "@/components/directory/BrowseByCountry";
import { Breadcrumbs } from "@/components/directory/Breadcrumbs";

export const metadata: Metadata = {
  title: "Airline codes: IATA, ICAO and callsigns – Infinite Journey",
  description: `Search ${meta.counts.airlines.toLocaleString("en")} airlines by name, 2-letter IATA code, ICAO code, callsign or country. Click a code to copy it.`,
  alternates: { canonical: "/airlines" },
};

export default function AirlinesPage() {
  const countries = allCountries().filter((c) => c.airlines > 0);
  return (
    <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Airlines", path: "/airlines" },
        ]}
      />
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-navy">Airline codes directory</h1>
      <p className="mt-2 max-w-3xl text-slate-700">
        {allAirlines().length.toLocaleString("en")} airlines with their IATA and ICAO codes, callsigns and home country.
        Search by any of them, then click a code to copy it.
      </p>
      <div className="mt-6">
        <AirlineDirectory countries={countries.map((c) => ({ code: c.code, name: c.name }))} />
      </div>
      <BrowseByCountry countries={countries} count={(c) => c.airlines} title="Airlines by country" />
      <aside className="mt-10 rounded-xl border bg-white p-4 text-sm text-slate-700">
        <p>
          <strong className="text-navy">About this list.</strong> Airline data comes from{" "}
          <a href="https://openflights.org/data.php" className="text-brand underline underline-offset-4">
            OpenFlights
          </a>{" "}
          (
          <a href="https://opendatacommons.org/licenses/odbl/1-0/" className="text-brand underline underline-offset-4">
            ODbL
          </a>
          ), keeping airlines marked active, with Pakistani and Gulf carriers checked by hand (last reviewed{" "}
          {meta.generatedAt}). Some listed airlines may no longer operate, and one code can belong to more than one
          airline. Logos are not shown; each airline appears with its code badge.
        </p>
      </aside>
    </main>
  );
}
