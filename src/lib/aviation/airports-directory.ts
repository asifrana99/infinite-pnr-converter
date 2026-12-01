import type { Airport } from "../../types/airport";
import data from "../../data/airports-directory.json";

/**
 * Full airport records (ICAO, coordinates, size, scheduled service) for the directory and detail
 * pages. ~2 MB: import only from server components / static generation, never from the converter.
 */
const AIRPORTS = data as Airport[];
const byIata = new Map(AIRPORTS.map((a) => [a.iata, a]));

export const directoryAirports = (): readonly Airport[] => AIRPORTS;
export const findDirectoryAirport = (code: string) => byIata.get(code.trim().toUpperCase());
/** Large + medium airports: these get their own /airport/{iata} page. */
export const majorAirports = () => AIRPORTS.filter((a) => a.type === "large" || a.type === "medium");

export const isMajor = (a: Airport) => a.type === "large" || a.type === "medium";
/** Airports of a country, major first, then by city. */
export const airportsInCountry = (countryCode: string) =>
  AIRPORTS.filter((a) => a.countryCode === countryCode).sort(
    (a, b) => Number(isMajor(b)) - Number(isMajor(a)) || a.city.localeCompare(b.city, "en"),
  );
