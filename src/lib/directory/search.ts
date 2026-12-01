import type { Airline } from "../../types/airline";

/** Case- and accent-insensitive form: "Zürich" -> "zurich", "İstanbul" -> "istanbul". */
export const fold = (s: string | undefined) =>
  (s ?? "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/ı/g, "i")
    .toLowerCase()
    .trim();

const words = (s: string) => s.split(/[^a-z0-9]+/).filter(Boolean);

/** Directory row for one airport (from airports-index.json). */
export interface AirportRow {
  iata: string;
  icao: string;
  name: string;
  city: string;
  countryCode: string;
  country: string;
  timeZone: string;
  type: "large" | "medium" | "small" | "heliport" | "seaplane";
  lat: number;
  lon: number;
}

interface Folded {
  code: string;
  icao: string;
  primary: string; // city (airports) / name (airlines)
  secondary: string; // name (airports) / callsign (airlines)
  country: string;
  all: string;
  wordList: string[];
}

export interface SearchIndex<T> {
  items: T[];
  folded: Folded[];
}

function fold4<T>(items: T[], pick: (t: T) => [string, string, string, string, string]): SearchIndex<T> {
  return {
    items,
    folded: items.map((t) => {
      const [code, icao, primary, secondary, country] = pick(t).map(fold) as [string, string, string, string, string];
      const all = `${code} ${icao} ${primary} ${secondary} ${country}`;
      return { code, icao, primary, secondary, country, all, wordList: words(`${primary} ${secondary} ${country}`) };
    }),
  };
}

export const indexAirports = (rows: AirportRow[]) => fold4(rows, (a) => [a.iata, a.icao, a.city, a.name, a.country]);
export const indexAirlines = (rows: Airline[]) =>
  fold4(rows, (a) => [a.iata, a.icao ?? "", a.name, a.callsign ?? "", a.country ?? ""]);

/**
 * Relevance: exact IATA 0, exact ICAO 1, primary field starts with the query 2, secondary starts 3,
 * any word starts 4, country starts 5, contains 6; multi-word queries need every word. -1 = no match.
 */
export function score(f: Folded, q: string): number {
  if (!q) return 0;
  if (f.code === q) return 0;
  if (f.icao === q) return 1;
  const terms = q.split(/\s+/);
  if (terms.length > 1) {
    if (!terms.every((t) => f.all.includes(t))) return -1;
    return f.primary.startsWith(q) ? 2 : f.secondary.startsWith(q) ? 3 : 6;
  }
  if (f.primary.startsWith(q)) return 2;
  if (f.secondary.startsWith(q)) return 3;
  if (f.code.startsWith(q) || f.icao.startsWith(q)) return 4;
  if (f.wordList.some((w) => w.startsWith(q))) return 4;
  if (f.country.startsWith(q)) return 5;
  if (f.all.includes(q)) return 6;
  return -1;
}

/** Filter + rank. `sortKey` orders results with equal relevance (and everything when there is no query). */
export function search<T>(
  index: SearchIndex<T>,
  query: string,
  opts: { filter?: (t: T) => boolean; sortKey: (t: T) => string },
): T[] {
  const q = fold(query);
  const hits: { t: T; s: number; k: string }[] = [];
  index.items.forEach((t, i) => {
    if (opts.filter && !opts.filter(t)) return;
    const s = score(index.folded[i], q);
    if (s >= 0) hits.push({ t, s, k: opts.sortKey(t) });
  });
  hits.sort((a, b) => a.s - b.s || a.k.localeCompare(b.k, "en"));
  return hits.map((h) => h.t);
}

/** Expand compact index rows (see scripts/build-data.mts). */
export function expandAirportIndex(
  data: { zones: string[]; airports: (string | number)[][] },
  countryName: (cc: string) => string | undefined,
): AirportRow[] {
  const TYPES = { L: "large", M: "medium", S: "small", H: "heliport", W: "seaplane" } as const;
  return data.airports.map(([iata, icao, name, city, cc, zone, type, lat, lon]) => ({
    iata: String(iata),
    icao: String(icao),
    name: String(name),
    city: String(city),
    countryCode: String(cc),
    country: countryName(String(cc)) ?? String(cc),
    timeZone: data.zones[Number(zone)],
    type: TYPES[type as keyof typeof TYPES],
    lat: Number(lat),
    lon: Number(lon),
  }));
}
