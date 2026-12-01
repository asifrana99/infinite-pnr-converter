import Link from "next/link";
import type { Country } from "@/types/airport";
import { countryPath } from "@/lib/site";
import { Flag } from "./Flag";

/** Grid of country links with a count each. */
export function BrowseByCountry({
  countries,
  count,
  title,
}: {
  countries: readonly Country[];
  count: (c: Country) => number;
  title: string;
}) {
  const list = countries.filter((c) => count(c) > 0);
  return (
    <section aria-labelledby="browse-title" className="mt-12">
      <h2 id="browse-title" className="text-xl font-semibold text-navy">
        {title}
      </h2>
      <ul className="mt-4 grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {list.map((c) => (
          <li key={c.code}>
            <Link
              href={countryPath(c.slug)}
              className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-slate-800 outline-none hover:bg-white focus-visible:ring-3 focus-visible:ring-brand/25"
            >
              <Flag code={c.code} />
              <span className="min-w-0 flex-1 truncate">{c.name}</span>
              <span className="text-xs text-slate-500 tabular-nums">{count(c)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
