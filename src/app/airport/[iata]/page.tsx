import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { airportsInCountry, findDirectoryAirport, isMajor, majorAirports } from "@/lib/aviation/airports-directory";
import { findCountry } from "@/lib/aviation/countries";
import { tzLabel } from "@/lib/format/dates";
import { absoluteUrl, airportPath, countryPath } from "@/lib/site";
import meta from "@/data/meta.json";
import { Breadcrumbs } from "@/components/directory/Breadcrumbs";
import { CopyCode } from "@/components/directory/CopyCode";
import { Flag } from "@/components/directory/Flag";
import { JsonLd } from "@/components/directory/JsonLd";
import { LocalTimeNow } from "@/components/directory/LocalTimeNow";

/** Only large and medium airports get a page (build plan §6.1); the rest are listed in the directory. */
export async function generateStaticParams() {
  return majorAirports().map((a) => ({ iata: a.iata.toLowerCase() }));
}

const SIZE = { large: "Large airport", medium: "Medium airport" } as const;
const utc = (zone: string, iso: string) => tzLabel(zone, iso).replace("GMT", "UTC") || "UTC";

/** Offsets in January and July of the data year (static, so the page can be pre-built). */
function offsets(zone: string) {
  const y = meta.generatedAt.slice(0, 4);
  const jan = utc(zone, `${y}-01-15T12:00:00Z`),
    jul = utc(zone, `${y}-07-15T12:00:00Z`);
  return jan === jul ? `${jan}, no daylight saving` : `${jan} in January, ${jul} in July`;
}

export async function generateMetadata({ params }: PageProps<"/airport/[iata]">): Promise<Metadata> {
  const { iata } = await params;
  const a = findDirectoryAirport(iata);
  if (!a || !isMajor(a)) return { title: "Airport not found – Infinite Journey" };
  return {
    title: `${a.city} (${a.iata}) – Airport code, ICAO and time zone`,
    description: `${a.name} in ${a.city}, ${a.country}: IATA code ${a.iata}${a.icao ? `, ICAO code ${a.icao}` : ""}, time zone ${a.timeZone} (${offsets(a.timeZone)}).`,
    alternates: { canonical: airportPath(a.iata) },
  };
}

export default async function AirportPage({ params }: PageProps<"/airport/[iata]">) {
  const { iata } = await params;
  if (iata !== iata.toLowerCase()) permanentRedirect(airportPath(iata));
  const a = findDirectoryAirport(iata);
  if (!a || !isMajor(a)) notFound();
  const country = findCountry(a.countryCode);
  const others = airportsInCountry(a.countryCode)
    .filter((x) => isMajor(x) && x.iata !== a.iata)
    .slice(0, 24);
  const map = `https://www.openstreetmap.org/?mlat=${a.lat}&mlon=${a.lon}#map=13/${a.lat}/${a.lon}`;
  const facts: [string, React.ReactNode][] = [
    ["IATA code", <CopyCode key="i" code={a.iata} />],
    ["ICAO code", a.icao ? <span className="font-mono">{a.icao}</span> : "Not in our data"],
    ["City", a.city],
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
        a.country
      ),
    ],
    [
      "Time zone",
      <span key="tz" className="font-mono">
        {a.timeZone}
      </span>,
    ],
    ["UTC offset", offsets(a.timeZone)],
    ["Local time now", <LocalTimeNow key="now" zone={a.timeZone} />],
    [
      "Coordinates",
      <span key="c">
        {a.lat?.toFixed(4)}, {a.lon?.toFixed(4)} ·{" "}
        <a href={map} target="_blank" rel="noopener noreferrer" className="text-brand underline underline-offset-4">
          View on OpenStreetMap
        </a>
      </span>,
    ],
    ["Size", `${SIZE[a.type as "large" | "medium"]}${a.scheduledService ? ", scheduled flights" : ""}`],
  ];

  return (
    <main id="main" className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Airports", path: "/airports" },
          { name: `${a.city} (${a.iata})`, path: airportPath(a.iata) },
        ]}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Airport",
          name: a.name,
          iataCode: a.iata,
          ...(a.icao ? { icaoCode: a.icao } : {}),
          geo: { "@type": "GeoCoordinates", latitude: a.lat, longitude: a.lon },
          address: { "@type": "PostalAddress", addressLocality: a.city, addressCountry: a.countryCode },
          url: absoluteUrl(airportPath(a.iata)),
        }}
      />
      <h1 className="mt-4 flex flex-wrap items-center gap-3 text-3xl font-semibold tracking-tight text-navy">
        <Flag code={a.countryCode} className="!h-6 !w-8" />
        {a.city} ({a.iata})
      </h1>
      <p className="mt-1 text-slate-700">
        {a.name}, {a.country}
      </p>

      <dl className="mt-6 divide-y rounded-xl border bg-white shadow-sm">
        {facts.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[9rem_1fr] items-center gap-3 px-4 py-3 text-sm">
            <dt className="font-medium text-slate-600">{k}</dt>
            <dd className="text-slate-900">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-xs text-slate-500">
        Flight times on GDS screens are local to each airport. The converter uses this time zone, including
        daylight-saving changes, to work out flight durations.
      </p>

      {others.length > 0 && country && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold text-navy">Other airports in {country.name}</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {others.map((x) => (
              <li key={x.iata}>
                <Link
                  href={airportPath(x.iata)}
                  className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-white"
                >
                  <span className="w-10 font-mono font-semibold text-navy">{x.iata}</span>
                  <span className="text-slate-800">
                    {x.city} <span className="text-slate-500">· {x.name}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href={countryPath(country.slug)}
            className="mt-3 inline-block text-sm text-brand underline underline-offset-4"
          >
            All airports and airlines in {country.name}
          </Link>
        </section>
      )}

      <p className="mt-10 text-sm">
        <Link href="/airports" className="text-brand underline underline-offset-4">
          Back to all airports
        </Link>{" "}
        ·{" "}
        <Link href="/" className="text-brand underline underline-offset-4">
          Convert a PNR
        </Link>
      </p>
      <p className="mt-3 text-xs text-slate-500">
        Airport data: OurAirports (public domain); time zone: mwgg/Airports and IANA.
      </p>
    </main>
  );
}
