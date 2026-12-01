import type { Airport, AirportType } from "../../types/airport";
import data from "../../data/airports.json";
import { countryName } from "./countries";

/**
 * Converter airport data: ~9,000 airports with an IATA code (OurAirports, public domain), time zones
 * validated at build time. Compact rows [iata, name, city, countryCode, zoneIndex, type]; the full
 * records (ICAO, coordinates) live in airports-directory.json for the directory pages.
 * Regenerate with `npm run data`. Unknown codes return undefined: never invent an airport.
 */
type Row = [iata: string, name: string, city: string, countryCode: string, zone: number, type: string];
const COMPACT = data as unknown as { zones: string[]; airports: Row[] };
const TYPES: Record<string, AirportType> = { L: "large", M: "medium", S: "small", H: "heliport", W: "seaplane" };

let index: Map<string, Airport> | undefined;
function getIndex() {
  if (!index) {
    index = new Map();
    for (const [iata, name, city, cc, zone, type] of COMPACT.airports)
      index.set(iata, {
        iata,
        name,
        city,
        countryCode: cc,
        country: countryName(cc) ?? cc,
        timeZone: COMPACT.zones[zone],
        type: TYPES[type],
      });
  }
  return index;
}

export const findAirport = (code: string) => getIndex().get(code.trim().toUpperCase());
export const allAirports = (): Airport[] => [...getIndex().values()];
export const airportCount = () => COMPACT.airports.length;
