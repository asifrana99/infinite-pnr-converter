"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { allAirlines, findAirline } from "@/lib/aviation/airlines";
import { indexAirlines, search } from "@/lib/directory/search";
import { airlinePath } from "@/lib/site";
import { AirlineLogo } from "@/components/airlines/AirlineLogo";
import { hasAirlineLogo } from "@/lib/aviation/logos";
import type { Airline } from "@/types/airline";

/** A code's logo belongs to its main airline; others sharing the code (often defunct) keep the code badge. */
const ownsLogo = (a: Airline) => findAirline(a.iata) === a && hasAirlineLogo(a.iata);
import { CopyCode } from "@/components/directory/CopyCode";
import { Flag } from "@/components/directory/Flag";
import { useDebounced } from "@/components/directory/useDebounced";

const PAGE = 120;
const field =
  "h-11 rounded-lg border border-input bg-white px-3 text-sm outline-none focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-brand/25";

export function AirlineDirectory({ countries }: { countries: { code: string; name: string }[] }) {
  const index = useMemo(() => indexAirlines([...allAirlines()]), []);
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("");
  const [logoOnly, setLogoOnly] = useState(false);
  const [visible, setVisible] = useState(PAGE);
  const q = useDebounced(query, 120);
  const results = useMemo(
    () =>
      search(index, q, {
        filter:
          country || logoOnly
            ? (a) => (!country || a.countryCode === country) && (!logoOnly || ownsLogo(a))
            : undefined,
        sortKey: (a) => a.name,
      }),
    [index, q, country, logoOnly],
  );
  const shown = results.slice(0, visible);

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-[1fr_16rem]">
        <div className="relative">
          <label htmlFor="airline-search" className="sr-only">
            Search airlines
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
            aria-hidden
          />
          <input
            id="airline-search"
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisible(PAGE);
            }}
            placeholder="Name, code (EK, UAE), callsign or country"
            autoComplete="off"
            className={`${field} w-full pl-9`}
          />
        </div>
        <div>
          <label htmlFor="airline-country" className="sr-only">
            Country
          </label>
          <select
            id="airline-country"
            value={country}
            onChange={(e) => {
              setCountry(e.target.value);
              setVisible(PAGE);
            }}
            className={`${field} w-full`}
          >
            <option value="">All countries</option>
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={logoOnly}
          onChange={(e) => {
            setLogoOnly(e.target.checked);
            setVisible(PAGE);
          }}
          className="size-4 accent-brand"
        />
        Has logo
      </label>
      <p role="status" aria-live="polite" className="mt-3 text-sm text-slate-600">
        {results.length === 0
          ? logoOnly && !q && !country
            ? "No airline logos have been added yet."
            : "No airline matches. Check the spelling or try the 2-character code."
          : `Showing ${shown.length.toLocaleString("en")} of ${results.length.toLocaleString("en")} airlines`}
      </p>

      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((a) => (
          <li key={`${a.iata}-${a.icao}-${a.name}`} className="flex gap-3 rounded-xl border bg-white p-4 shadow-sm">
            <AirlineLogo code={a.iata} name={a.name} loading="lazy" showLogo={ownsLogo(a)} />
            <div className="min-w-0 flex-1">
              <Link href={airlinePath(a.iata)} className="font-medium text-navy underline-offset-4 hover:underline">
                {a.name}
              </Link>
              <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-2 text-xs text-slate-600">
                {a.icao && (
                  <>
                    <dt>ICAO</dt>
                    <dd className="font-mono text-slate-800">{a.icao}</dd>
                  </>
                )}
                {a.callsign && (
                  <>
                    <dt>Callsign</dt>
                    <dd className="truncate text-slate-800">{a.callsign}</dd>
                  </>
                )}
              </dl>
              {a.country && (
                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-700">
                  {a.countryCode && <Flag code={a.countryCode} />} {a.country}
                </p>
              )}
            </div>
            <CopyCode code={a.iata} />
          </li>
        ))}
      </ul>
      {results.length > visible && (
        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => setVisible((v) => v + PAGE)}
            className="h-11 rounded-lg border bg-white px-5 text-sm font-medium text-navy shadow-sm outline-none hover:bg-brand-50 focus-visible:ring-3 focus-visible:ring-brand/25"
          >
            Show {Math.min(PAGE, results.length - visible)} more
          </button>
        </div>
      )}
    </div>
  );
}
