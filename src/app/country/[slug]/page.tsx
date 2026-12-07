import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { allCountries, findCountryBySlug } from "@/lib/aviation/countries";
import { airlinesInCountry, findAirlines } from "@/lib/aviation/airlines";
import { airportsInCountry, isMajor } from "@/lib/aviation/airports-directory";
import { airlinePath, airportPath, countryPath } from "@/lib/site";
import { AirlineLogo } from "@/components/airlines/AirlineLogo";
import { Breadcrumbs } from "@/components/directory/Breadcrumbs";
import { Flag } from "@/components/directory/Flag";
import { SizeTag } from "@/components/directory/SizeTag";

export async function generateStaticParams() {
  return allCountries().map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/country/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = findCountryBySlug(slug);
  if (!c) return { title: "Country not found – Infinite Journey" };
  return {
    title: `${c.name}: airline and airport codes – Infinite Journey`,
    description: `${c.airlines} airline${c.airlines === 1 ? "" : "s"} and ${c.airports} airport${c.airports === 1 ? "" : "s"} in ${c.name}, with IATA and ICAO codes and time zones.`,
    alternates: { canonical: countryPath(c.slug) },
  };
}

export default async function CountryPage({ params }: PageProps<"/country/[slug]">) {
  const { slug } = await params;
  const c = findCountryBySlug(slug);
  if (!c) notFound();
  const airlines = airlinesInCountry(c.code);
  const airports = airportsInCountry(c.code);
  const major = airports.filter(isMajor),
    minor = airports.filter((a) => !isMajor(a));

  return (
    <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: c.name, path: countryPath(c.slug) },
        ]}
      />
      <h1 className="mt-4 flex flex-wrap items-center gap-3 text-3xl font-semibold tracking-tight text-navy">
        <Flag code={c.code} className="!h-6 !w-8" /> {c.name}
      </h1>
      <p className="mt-1 text-slate-700">
        {airlines.length} airline code{airlines.length === 1 ? "" : "s"} · {c.airports} airport
        {c.airports === 1 ? "" : "s"} ({c.majorAirports} large or medium)
      </p>

      <section aria-labelledby="airlines-h" className="mt-8">
        <h2 id="airlines-h" className="text-xl font-semibold text-navy">
          Airlines in {c.name} ({airlines.length})
        </h2>
        {airlines.length ? (
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {airlines.map((a) => (
              <li key={a.iata}>
                <Link
                  href={airlinePath(a.iata)}
                  className="flex items-center gap-3 rounded-xl border bg-white p-3 shadow-sm outline-none hover:border-brand/40 focus-visible:ring-3 focus-visible:ring-brand/25"
                >
                  <AirlineLogo code={a.iata} name={a.name} size="sm" loading="lazy" />
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-navy">{a.name}</span>
                    <span className="block text-xs text-slate-600">
                      {a.iata}
                      {a.icao ? ` · ${a.icao}` : ""}
                      {findAirlines(a.iata).length > 1 ? " · shared code" : ""}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-slate-600">No airlines from {c.name} in our data.</p>
        )}
      </section>

      <section aria-labelledby="airports-h" className="mt-10">
        <h2 id="airports-h" className="text-xl font-semibold text-navy">
          Airports in {c.name} ({c.airports})
        </h2>
        {major.length > 0 && (
          <div className="mt-3 overflow-x-auto rounded-xl border bg-white shadow-sm">
            <table className="w-full border-collapse text-sm">
              <caption className="sr-only">Large and medium airports</caption>
              <thead className="border-b bg-surface text-left text-xs font-semibold tracking-wide text-slate-600 uppercase">
                <tr>
                  <th scope="col" className="px-3 py-2">
                    Code
                  </th>
                  <th scope="col" className="px-3 py-2">
                    City
                  </th>
                  <th scope="col" className="px-3 py-2">
                    Airport
                  </th>
                  <th scope="col" className="hidden px-3 py-2 sm:table-cell">
                    ICAO
                  </th>
                </tr>
              </thead>
              <tbody>
                {major.map((a) => (
                  <tr key={a.iata} className="border-b last:border-0">
                    <td className="px-3 py-2 font-mono font-semibold text-navy">{a.iata}</td>
                    <td className="px-3 py-2">{a.city}</td>
                    <td className="px-3 py-2">
                      <Link href={airportPath(a.iata)} className="text-brand underline-offset-4 hover:underline">
                        {a.name}
                      </Link>
                    </td>
                    <td className="hidden px-3 py-2 font-mono text-slate-700 sm:table-cell">{a.icao ?? "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {minor.length > 0 && (
          <>
            <h3 className="mt-6 text-sm font-semibold text-slate-700">Smaller airfields ({minor.length})</h3>
            <ul className="mt-2 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
              {minor.map((a) => (
                <li key={a.iata} className="text-slate-700">
                  <span className="font-mono font-semibold text-navy">{a.iata}</span> {a.city}
                  <span className="text-slate-500"> · {a.name}</span>
                  <SizeTag type={a.type} />
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <p className="mt-10 text-sm">
        <Link href="/airlines" className="text-brand underline underline-offset-4">
          All airlines
        </Link>{" "}
        ·{" "}
        <Link href="/airports" className="text-brand underline underline-offset-4">
          All airports
        </Link>{" "}
        ·{" "}
        <Link href="/" className="text-brand underline underline-offset-4">
          Convert a PNR
        </Link>
      </p>
    </main>
  );
}
