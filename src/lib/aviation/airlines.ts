import type { Airline } from "../../types/airline";
import data from "../../data/airlines.json";

/**
 * Airlines from OpenFlights (ODbL; attribution required) plus curated corrections in
 * data/airline-overrides.json. One IATA code can map to several records; the generated file is
 * already ordered so the preferred record (curated, then with ICAO/callsign) comes first.
 * No logos are bundled (see data/logos.json). Regenerate with `npm run data`.
 */
const AIRLINES = data as Airline[];
const byIata = new Map<string, Airline[]>();
for (const a of AIRLINES) byIata.set(a.iata, [...(byIata.get(a.iata) ?? []), a]);

/** Preferred record for a code, or undefined. */
export const findAirline = (code: string) => byIata.get(code.trim().toUpperCase())?.[0];
/** Every record for a code (shared codes exist in the wild), preferred first. */
export const findAirlines = (code: string): readonly Airline[] => byIata.get(code.trim().toUpperCase()) ?? [];
export const allAirlines = (): readonly Airline[] => AIRLINES;

/** Every distinct IATA code (one /airline/{code} page each). */
export const airlineCodes = (): string[] => [...byIata.keys()];
/** Preferred record per code for a country, sorted by name. */
export const airlinesInCountry = (countryCode: string): Airline[] =>
  [...byIata.values()]
    .map((list) => list[0])
    .filter((a) => a.countryCode === countryCode)
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
