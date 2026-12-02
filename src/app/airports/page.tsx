import type { Metadata } from "next";
import { directoryAirports } from "@/lib/aviation/airports-directory";
import { allCountries, countryName } from "@/lib/aviation/countries";
import type { AirportRow } from "@/lib/directory/search";
import meta from "@/data/meta.json";
import { AirportDirectory } from "@/components/airports/AirportDirectory";
import { BrowseByCountry } from "@/components/directory/BrowseByCountry";
import { PageHero } from "@/components/layout/PageHero";

export const metadata: Metadata = {
  title: "Airport codes: IATA, ICAO and time zones – Infinite Journey",
  description: `Search ${meta.counts.airports.toLocaleString("en")} airports by city, name, 3-letter IATA code, ICAO code or country, with local time zones. Click a code to copy it.`,
  alternates: { canonical: "/airports" },
};

export default function AirportsPage() {
  const all = directoryAirports();
  const initialRows: AirportRow[] = [...all]
    .sort((a, b) => `${a.city} ${a.iata}`.localeCompare(`${b.city} ${b.iata}`, "en"))
    .slice(0, 120)
    .map((a) => ({
      iata: a.iata,
      icao: a.icao ?? "",
      name: a.name,
      city: a.city,
      countryCode: a.countryCode,
      country: countryName(a.countryCode) ?? a.countryCode,
      timeZone: a.timeZone,
      type: a.type ?? "small",
      lat: Math.round(a.lat! * 100) / 100,
      lon: Math.round(a.lon! * 100) / 100,
    }));
  const countries = allCountries().filter((c) => c.airports > 0);
  return (
    <>
      <PageHero
        title="Airport codes directory"
        crumbs={[
          { name: "Home", path: "/" },
          { name: "Airports", path: "/airports" },
        ]}
        intro={
          <>
            {all.length.toLocaleString("en")} airports with an IATA code, including{" "}
            {meta.counts.majorAirports.toLocaleString("en")} large and medium airports that have their own page. Search
            by city, airport name, IATA or ICAO code, or country.
          </>
        }
      />
      <main id="main" className="mx-auto w-full max-w-site flex-1 px-4 py-8 sm:px-6">
        <div>
          <AirportDirectory
            initialRows={initialRows}
            total={all.length}
            countries={countries.map((c) => ({ code: c.code, name: c.name }))}
          />
        </div>
        <BrowseByCountry countries={countries} count={(c) => c.airports} title="Airports by country" />
        <aside className="mt-10 rounded-xl border bg-white p-4 text-sm text-slate-700">
          <strong className="text-navy">About this list.</strong> Airports from{" "}
          <a href="https://ourairports.com/data/" className="text-brand underline underline-offset-4">
            OurAirports
          </a>{" "}
          (public domain); time zones from mwgg/Airports and the IANA time zone database, checked against each
          airport&apos;s country. Data updated {meta.generatedAt}.
        </aside>
      </main>
    </>
  );
}
