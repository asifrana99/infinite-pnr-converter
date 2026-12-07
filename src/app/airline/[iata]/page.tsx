import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { airlineCodes, airlinesInCountry, findAirlines } from "@/lib/aviation/airlines";
import { findCountry } from "@/lib/aviation/countries";
import { absoluteUrl, airlinePath, countryPath } from "@/lib/site";
import { AirlineLogo } from "@/components/airlines/AirlineLogo";
import { Breadcrumbs } from "@/components/directory/Breadcrumbs";
import { CopyCode } from "@/components/directory/CopyCode";
import { Flag } from "@/components/directory/Flag";
import { JsonLd } from "@/components/directory/JsonLd";

export async function generateStaticParams() {
  return airlineCodes().map((c) => ({ iata: c.toLowerCase() }));
}

export async function generateMetadata({ params }: PageProps<"/airline/[iata]">): Promise<Metadata> {
  const { iata } = await params;
  const a = findAirlines(iata)[0];
  if (!a) return { title: "Airline not found – Infinite Journey" };
  return {
    title: `${a.name} (${a.iata}) – Airline code, ICAO and country`,
    description: `${a.name}: IATA code ${a.iata}${a.icao ? `, ICAO code ${a.icao}` : ""}${a.callsign ? `, callsign ${a.callsign}` : ""}${a.country ? `, based in ${a.country}` : ""}.`,
    alternates: { canonical: airlinePath(a.iata) },
  };
}

export default async function AirlinePage({ params }: PageProps<"/airline/[iata]">) {
  const { iata } = await params;
  if (iata !== iata.toLowerCase()) permanentRedirect(airlinePath(iata));
  const records = findAirlines(iata);
  if (!records.length) notFound();
  const a = records[0];
  const country = a.countryCode ? findCountry(a.countryCode) : undefined;
  const sameCountry = a.countryCode
    ? airlinesInCountry(a.countryCode)
        .filter((x) => x.iata !== a.iata)
        .slice(0, 24)
    : [];
  const facts: [string, React.ReactNode][] = [
    ["IATA code", <CopyCode key="i" code={a.iata} />],
    ["ICAO code", a.icao ? <span className="font-mono">{a.icao}</span> : "Not in our data"],
    ["Callsign", a.callsign ?? "Not in our data"],
    [
      "Country",
      country ? (
        <Link
          href={countryPath(country.slug)}
          className="inline-flex items-center gap-2 text-brand underline-offset-4 hover:underline"
        >
          <Flag code={country.code} /> {country.name}
        </Link>
      ) : (
        (a.country ?? "Not in our data")
      ),
    ],
  ];
  if (a.website)
    facts.push([
      "Website",
      <a key="w" href={a.website} className="text-brand underline">
        {a.website}
      </a>,
    ]);

  return (
    <main id="main" className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Airlines", path: "/airlines" },
          { name: `${a.name} (${a.iata})`, path: airlinePath(a.iata) },
        ]}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Airline",
          name: a.name,
          iataCode: a.iata,
          ...(a.website ? { sameAs: a.website } : {}),
          url: absoluteUrl(airlinePath(a.iata)),
        }}
      />
      <div className="mt-4 flex items-center gap-4">
        <AirlineLogo code={a.iata} name={a.name} size="lg" />
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-navy">{a.name}</h1>
          <p className="text-slate-600">
            Airline code {a.iata}
            {a.icao ? ` · ICAO ${a.icao}` : ""}
          </p>
        </div>
      </div>

      <dl className="mt-6 divide-y rounded-xl border bg-white shadow-sm">
        {facts.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[9rem_1fr] items-center gap-3 px-4 py-3 text-sm">
            <dt className="font-medium text-slate-600">{k}</dt>
            <dd className="text-slate-900">{v}</dd>
          </div>
        ))}
      </dl>
      {a.source === "curated" && (
        <p className="mt-2 text-xs text-slate-500">Details checked by hand on {a.verifiedAt}.</p>
      )}

      {records.length > 1 && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold text-navy">Other airlines listed with code {a.iata}</h2>
          <p className="mt-1 text-sm text-slate-600">
            IATA codes are sometimes shared or reused. The airline above is the one most likely meant in a current
            booking.
          </p>
          <ul className="mt-3 space-y-1 text-sm text-slate-800">
            {records.slice(1).map((r) => (
              <li key={`${r.icao}-${r.name}`}>
                {r.name}
                {r.icao ? ` (ICAO ${r.icao})` : ""}
                {r.country ? `, ${r.country}` : ""}
              </li>
            ))}
          </ul>
        </section>
      )}

      {sameCountry.length > 0 && country && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold text-navy">More airlines from {country.name}</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {sameCountry.map((x) => (
              <li key={x.iata}>
                <Link
                  href={airlinePath(x.iata)}
                  className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-white"
                >
                  <span className="w-8 font-mono font-semibold text-navy">{x.iata}</span>
                  <span className="text-slate-800">{x.name}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href={countryPath(country.slug)}
            className="mt-3 inline-block text-sm text-brand underline underline-offset-4"
          >
            All airlines and airports in {country.name}
          </Link>
        </section>
      )}

      <p className="mt-10 text-sm">
        <Link href="/airlines" className="text-brand underline underline-offset-4">
          Back to all airlines
        </Link>{" "}
        ·{" "}
        <Link href="/" className="text-brand underline underline-offset-4">
          Convert a PNR
        </Link>
      </p>
      <p className="mt-3 text-xs text-slate-500">Airline data: OpenFlights (ODbL) with hand-checked corrections.</p>
    </main>
  );
}
