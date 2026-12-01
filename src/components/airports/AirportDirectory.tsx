"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { expandAirportIndex, indexAirports, search, type AirportRow, type SearchIndex } from "@/lib/directory/search";
import { airportPath } from "@/lib/site";
import { CopyCode } from "@/components/directory/CopyCode";
import { Flag } from "@/components/directory/Flag";
import { SizeTag } from "@/components/directory/SizeTag";
import { useDebounced } from "@/components/directory/useDebounced";

const PAGE = 120;
const field =
  "h-11 rounded-lg border border-input bg-white px-3 text-sm outline-none focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-brand/25";
type Sort = "city" | "code" | "country";
const SORT_KEY: Record<Sort, (a: AirportRow) => string> = {
  city: (a) => `${a.city} ${a.iata}`,
  code: (a) => a.iata,
  country: (a) => `${a.country} ${a.city}`,
};
const isMajor = (a: AirportRow) => a.type === "large" || a.type === "medium";

interface Props {
  /** First rows, server-rendered (all airports sorted by city) so the page is useful before the index loads. */
  initialRows: AirportRow[];
  total: number;
  countries: { code: string; name: string }[];
}

export function AirportDirectory({ initialRows, total, countries }: Props) {
  const [index, setIndex] = useState<SearchIndex<AirportRow> | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("");
  const [size, setSize] = useState<"all" | "major">("all");
  const [sort, setSort] = useState<Sort>("city");
  const [visible, setVisible] = useState(PAGE);
  const q = useDebounced(query, 120);

  // The full index (~9,000 rows) loads on first interaction with the search controls or "Show more",
  // so the server-rendered first rows appear without any work on the phone's main thread.
  const requested = useRef(false);
  const loadIndex = useCallback(() => {
    if (requested.current) return;
    requested.current = true;
    Promise.all([import("@/data/airports-index.json"), import("@/lib/aviation/countries")]).then(
      ([data, c]) => setIndex(indexAirports(expandAirportIndex(data.default, c.countryName))),
      () => setFailed(true),
    );
  }, []);

  const filtered = !!(q || country || size !== "all" || sort !== "city");
  const results = useMemo(() => {
    if (!index) return initialRows;
    return search(index, q, {
      filter: (a) => (!country || a.countryCode === country) && (size === "all" || isMajor(a)),
      sortKey: SORT_KEY[sort],
    });
  }, [index, q, country, size, sort, initialRows]);
  const shown = results.slice(0, visible);
  const waiting = !index && (filtered || visible > PAGE) && !failed;
  // Every control change also requests the index (covers keyboard, assistive tech and scripted changes).
  const reset = () => {
    loadIndex();
    setVisible(PAGE);
  };

  return (
    <div>
      <div
        className="grid gap-3 md:grid-cols-[1fr_14rem_10rem_10rem]"
        onFocus={loadIndex}
        onPointerDown={loadIndex}
        onPointerEnter={loadIndex}
      >
        <div className="relative">
          <label htmlFor="airport-search" className="sr-only">
            Search airports
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
            aria-hidden
          />
          <input
            id="airport-search"
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              reset();
            }}
            placeholder="City, airport, IATA (LHE), ICAO (OPLA) or country"
            autoComplete="off"
            className={`${field} w-full pl-9`}
          />
        </div>
        <select
          aria-label="Country"
          value={country}
          onChange={(e) => {
            setCountry(e.target.value);
            reset();
          }}
          className={field}
        >
          <option value="">All countries</option>
          {countries.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Airport size"
          value={size}
          onChange={(e) => {
            setSize(e.target.value as "all" | "major");
            reset();
          }}
          className={field}
        >
          <option value="all">All sizes</option>
          <option value="major">Major only</option>
        </select>
        <select
          aria-label="Sort by"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value as Sort);
            reset();
          }}
          className={field}
        >
          <option value="city">Sort by city</option>
          <option value="code">Sort by code</option>
          <option value="country">Sort by country</option>
        </select>
      </div>
      <p role="status" aria-live="polite" className="mt-3 text-sm text-slate-600">
        {failed
          ? "Could not load the full airport list. Reload the page to search."
          : waiting
            ? "Loading the full list of airports…"
            : results.length === 0
              ? "No airport matches. Try the city name or the 3-letter code."
              : `Showing ${shown.length.toLocaleString("en")} of ${(index ? results.length : total).toLocaleString("en")} airports`}
      </p>

      <div className="mt-3 overflow-x-auto rounded-xl border bg-white shadow-sm">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">Airports</caption>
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
              <th scope="col" className="hidden px-3 py-2 md:table-cell">
                Time zone
              </th>
            </tr>
          </thead>
          <tbody>
            {(waiting ? [] : shown).map((a) => (
              <tr key={a.iata} className="border-b last:border-0">
                <td className="px-2 py-2 align-top">
                  <CopyCode code={a.iata} />
                </td>
                <td className="px-3 py-2.5 align-top">
                  <span className="flex items-center gap-2">
                    <Flag code={a.countryCode} />
                    <span>
                      <span className="font-medium text-slate-900">{a.city}</span>
                      <span className="block text-xs text-slate-600">{a.country}</span>
                    </span>
                  </span>
                </td>
                <td className="px-3 py-2.5 align-top" title={`Coordinates ${a.lat}, ${a.lon}`}>
                  {isMajor(a) ? (
                    <Link href={airportPath(a.iata)} className="text-navy underline-offset-4 hover:underline">
                      {a.name}
                    </Link>
                  ) : (
                    <span className="text-slate-800">{a.name}</span>
                  )}
                  <SizeTag type={a.type} />
                </td>
                <td className="hidden px-3 py-2.5 align-top font-mono text-slate-700 sm:table-cell">{a.icao || "–"}</td>
                <td className="hidden px-3 py-2.5 align-top text-slate-700 md:table-cell">{a.timeZone}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!waiting && (index ? results.length : total) > visible && (
        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => {
              loadIndex();
              setVisible((v) => v + PAGE);
            }}
            className="h-11 rounded-lg border bg-white px-5 text-sm font-medium text-navy shadow-sm outline-none hover:bg-brand-50 focus-visible:ring-3 focus-visible:ring-brand/25"
          >
            Show {Math.min(PAGE, (index ? results.length : total) - visible)} more
          </button>
        </div>
      )}
    </div>
  );
}
