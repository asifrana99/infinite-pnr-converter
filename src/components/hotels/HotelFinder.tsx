"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { LayoutGrid, Search, SlidersHorizontal, Table2 } from "lucide-react";
import {
  categoryCounts,
  filterOptions,
  filtersToQuery,
  findHotels,
  isFiltered,
  NO_FILTERS,
  panelFilterCount,
  parseFilters,
  withoutWalkingTime,
  type HotelFilters,
  type HotelSort,
} from "@/lib/hotels/finder";
import { ACCESS, BANDS, CATEGORIES, CITY } from "@/lib/hotels/labels";
import type { HotelCategory, HotelCity, PublicHotel } from "@/types/hotel";
import { useShortlist } from "@/hooks/useShortlist";
import { rememberFinder } from "./BackToFinder";
import { HotelCard } from "./HotelCard";
import { HotelShare } from "./HotelShare";
import { HotelTable } from "./HotelTable";

const PAGE = 24;
const focus = "outline-none focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-brand/40";
const field = `h-11 w-full min-w-0 rounded-lg border border-input bg-white px-3 text-sm ${focus}`;
const button = `h-11 rounded-lg border bg-white px-4 text-sm font-medium text-navy hover:bg-brand-50 ${focus}`;

interface Props {
  city: HotelCity;
  hotels: PublicHotel[];
}

/** The finder with its filters read from the page address. Must be inside <Suspense>. */
export const HotelFinder = (props: Props) => <HotelFinderView {...props} query={useSearchParams().toString()} />;

const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`min-h-11 rounded-full border px-4 text-sm font-medium ${focus} ${
        on ? "border-navy bg-navy text-white" : "border-slate-300 bg-white text-navy hover:bg-brand-50"
      }`}
    >
      {children}
    </button>
  );
}

function ChipGroup<T extends string>({
  label,
  items,
  value,
  onChange,
}: {
  label: string;
  items: { id: T; label: string }[];
  value: T[];
  onChange: (v: T[]) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="text-xs font-semibold text-slate-600">{label}</legend>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {items.map((i) => (
          <Chip key={i.id} on={value.includes(i.id)} onClick={() => onChange(toggle(value, i.id))}>
            {i.label}
          </Chip>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * The address bar holds every filter, so a filtered list can be bookmarked or shared. `query` is the part after "?";
 * changes go through history.replaceState, which Next.js feeds back into useSearchParams.
 */
export function HotelFinderView({ city, hotels, query }: Props & { query: string }) {
  const { name, mosque } = CITY[city];
  const options = useMemo(() => filterOptions(hotels), [hotels]);
  const fromUrl = useMemo(() => parseFilters(new URLSearchParams(query), options), [query, options]);
  const urlQuery = filtersToQuery(fromUrl);

  // The page reacts to each click at once and the address follows. `sent` is what we last wrote there, so any other
  // change of the address (a link, Back) is recognised and replaces the filters.
  const [filters, setFilters] = useState(fromUrl);
  const [seen, setSeen] = useState(urlQuery);
  const [sent, setSent] = useState(urlQuery);
  if (urlQuery !== seen) {
    setSeen(urlQuery);
    if (urlQuery !== sent) {
      setSent(urlQuery);
      setFilters(fromUrl);
    }
  }
  const wanted = filtersToQuery(filters);
  useEffect(() => rememberFinder(city, wanted), [city, wanted]);
  useEffect(() => {
    if (wanted === sent) return;
    const t = setTimeout(() => {
      setSent(wanted);
      window.history.replaceState(null, "", window.location.pathname + wanted);
    }, 200);
    return () => clearTimeout(t);
  }, [wanted, sent]);

  const set = (change: Partial<HotelFilters>) => setFilters((f) => ({ ...f, ...change }));
  const clear = () => set({ ...NO_FILTERS, sort: filters.sort, view: filters.view });
  const toggleCategory = (c: HotelCategory) => setFilters((f) => ({ ...f, cat: toggle(f.cat, c) }));
  // Next.js keeps the other city's page hidden in the document, so ids must differ between cities.
  const id = (part: string) => `hotel-${part}-${city}`;

  const results = useMemo(() => findHotels(hotels, filters), [hotels, filters]);
  const counts = useMemo(() => categoryCounts(hotels, filters), [hotels, filters]);
  const noTime = withoutWalkingTime(hotels, filters);

  // "Show more" starts again whenever the list changes.
  const listKey = filtersToQuery({ ...filters, view: "cards" });
  const [more, setMore] = useState({ key: listKey, count: PAGE });
  const visible = more.key === listKey ? more.count : PAGE;
  const shown = results.slice(0, visible);

  // In the order they were ticked; a hotel that is no longer published drops out.
  const shortlist = useShortlist(city);
  const picked = shortlist.slugs.flatMap((s) => hotels.find((h) => h.slug === s) ?? []);

  const [panelOpen, setPanelOpen] = useState(false);
  const active = panelFilterCount(filters);

  return (
    <div>
      <fieldset className="min-w-0">
        <legend className="text-sm font-semibold text-navy">
          Category <span className="font-normal text-slate-600">(choose one or more)</span>
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          <Chip on={filters.cat.length === 0} onClick={() => set({ cat: [] })}>
            All ({counts.all})
          </Chip>
          {CATEGORIES.map((c) => (
            <Chip key={c.id} on={filters.cat.includes(c.id)} onClick={() => toggleCategory(c.id)}>
              {c.label} ({counts[c.id]})
            </Chip>
          ))}
        </div>
      </fieldset>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_13rem_auto]">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <label htmlFor={id("search")} className="sr-only">
            Search hotels
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-500"
            aria-hidden
          />
          <input
            id={id("search")}
            type="search"
            value={filters.q}
            maxLength={100}
            onChange={(e) => set({ q: e.target.value })}
            placeholder="Hotel name, area or street"
            autoComplete="off"
            className={`${field} pl-9`}
          />
        </div>
        <div>
          <label htmlFor={id("sort")} className="sr-only">
            Sort by
          </label>
          <select
            id={id("sort")}
            value={filters.sort}
            onChange={(e) => set({ sort: e.target.value as HotelSort })}
            className={field}
          >
            <option value="nearest">Nearest first</option>
            <option value="name">Name A–Z</option>
            <option value="stars">Stars, high to low</option>
          </select>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setPanelOpen((o) => !o)}
            aria-expanded={panelOpen}
            aria-controls={id("filters")}
            className={`${button} inline-flex flex-1 items-center justify-center gap-2 lg:hidden`}
          >
            <SlidersHorizontal className="size-4" aria-hidden />
            Filters{active > 0 && ` (${active})`}
          </button>
          <div role="group" aria-label="View" className="flex flex-1 lg:flex-none">
            {(
              [
                ["cards", "Cards", LayoutGrid],
                ["table", "Compact", Table2],
              ] as const
            ).map(([view, label, Icon]) => (
              <button
                key={view}
                type="button"
                aria-pressed={filters.view === view}
                onClick={() => set({ view })}
                className={`inline-flex h-11 flex-1 items-center justify-center gap-1.5 border px-3 text-sm font-medium first:rounded-l-lg last:rounded-r-lg last:border-l-0 focus-visible:z-10 ${focus} ${
                  filters.view === view ? "border-navy bg-navy text-white" : "bg-white text-navy hover:bg-brand-50"
                }`}
              >
                <Icon className="size-4" aria-hidden />
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div
        id={id("filters")}
        className={`${panelOpen ? "" : "hidden"} mt-3 space-y-4 rounded-xl border bg-white p-4 lg:block`}
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <ChipGroup
            label={`Walking time to ${mosque}`}
            items={BANDS}
            value={filters.band}
            onChange={(band) => set({ band })}
          />
          <ChipGroup label="Access" items={ACCESS} value={filters.access} onChange={(access) => set({ access })} />
        </div>
        <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
          <div className="w-full sm:w-64">
            <label htmlFor={id("area")} className="text-xs font-semibold text-slate-600">
              Area or street
            </label>
            <select
              id={id("area")}
              value={filters.area}
              onChange={(e) => set({ area: e.target.value })}
              className={`${field} mt-1.5`}
            >
              <option value="">All areas and streets</option>
              <optgroup label="Areas">
                {options.areas.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </optgroup>
              {options.streets.length > 0 && (
                <optgroup label="Streets">
                  {options.streets.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>
          {city === "makkah" && options.gates.length > 0 && (
            <div className="w-full sm:w-64">
              <label htmlFor={id("gate")} className="text-xs font-semibold text-slate-600">
                Nearest gate
              </label>
              <select
                id={id("gate")}
                value={filters.gate}
                onChange={(e) => set({ gate: e.target.value })}
                className={`${field} mt-1.5`}
              >
                <option value="">Any gate</option>
                {options.gates.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </div>
          )}
          {(
            [
              ["photo", "Has photo"],
              ...(options.verified
                ? ([["verified", `Verified by ${hotels.find((h) => h.verifiedBy)?.verifiedBy}`]] as const)
                : []),
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm text-slate-800">
              <input
                type="checkbox"
                checked={filters[key]}
                onChange={(e) => set({ [key]: e.target.checked })}
                className="size-4 accent-brand"
              />
              {label}
            </label>
          ))}
        </div>
      </div>

      <div className="mt-4 flex min-h-11 flex-wrap items-center justify-between gap-x-4">
        <p role="status" aria-live="polite" className="text-sm text-slate-700">
          {results.length === 0
            ? "No hotels match these filters."
            : `Showing ${shown.length} of ${results.length} ${results.length === 1 ? "hotel" : "hotels"}`}
          {noTime > 0 && ` (${noTime} left out: no walking time listed)`}
        </p>
        {isFiltered(filters) && (
          <button
            type="button"
            onClick={clear}
            className={`rounded px-1 py-2 text-sm font-medium text-brand underline underline-offset-4 ${focus}`}
          >
            Clear filters
          </button>
        )}
      </div>

      <h2 className="sr-only">Results</h2>
      {results.length === 0 ? (
        <p className="mt-2 rounded-xl border bg-white px-6 py-10 text-center text-slate-700">
          Try another category, a longer walking time, or fewer filters.
        </p>
      ) : filters.view === "table" ? (
        <div className="mt-2">
          <HotelTable hotels={shown} caption={`${name} hotels`} />
        </div>
      ) : (
        <ul className="mt-2 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {shown.map((h) => (
            <li key={h.slug} className="min-w-0">
              <HotelCard hotel={h} />
            </li>
          ))}
        </ul>
      )}
      {results.length > visible && (
        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => setMore({ key: listKey, count: visible + PAGE })}
            className={`${button} px-5 shadow-sm`}
          >
            Show {Math.min(PAGE, results.length - visible)} more
          </button>
        </div>
      )}
      {picked.length > 0 && (
        // Sticks to the bottom of the screen while the list scrolls, and never covers the footer.
        <section
          aria-label="Shortlist"
          className="sticky bottom-0 z-30 -mx-4 mt-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t bg-white px-4 py-3 shadow-[0_-4px_12px_rgb(11_31_58/0.12)] sm:mx-0 sm:rounded-t-xl sm:border"
        >
          <p className="flex flex-1 items-center justify-between gap-3 text-sm font-semibold text-navy sm:flex-none">
            <span role="status">
              {picked.length} {picked.length === 1 ? "hotel" : "hotels"} selected
            </span>
            <button
              type="button"
              onClick={shortlist.clear}
              className={`min-h-9 rounded px-2 text-sm font-medium text-brand underline underline-offset-4 ${focus}`}
            >
              Clear shortlist
            </button>
          </p>
          <div className="w-full sm:w-auto">
            <HotelShare city={city} hotels={picked} />
          </div>
        </section>
      )}
    </div>
  );
}
