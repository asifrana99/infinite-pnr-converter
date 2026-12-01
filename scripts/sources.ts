/** Open datasets used by the data pipeline. Licences checked 2026-12-01. */
export const SOURCES = [
  {
    id: "ourairports-airports",
    file: "airports.csv",
    url: "https://davidmegginson.github.io/ourairports-data/airports.csv",
    name: "OurAirports",
    licence: "Public domain",
    homepage: "https://ourairports.com/data/",
  },
  {
    id: "ourairports-countries",
    file: "countries.csv",
    url: "https://davidmegginson.github.io/ourairports-data/countries.csv",
    name: "OurAirports",
    licence: "Public domain",
    homepage: "https://ourairports.com/data/",
  },
  {
    id: "mwgg-airports",
    file: "mwgg-airports.json",
    url: "https://raw.githubusercontent.com/mwgg/Airports/master/airports.json",
    name: "mwgg/Airports (time zones)",
    licence: "MIT",
    homepage: "https://github.com/mwgg/Airports",
  },
  {
    id: "openflights-airlines",
    file: "airlines.dat",
    url: "https://raw.githubusercontent.com/jpatokal/openflights/master/data/airlines.dat",
    name: "OpenFlights",
    licence: "Open Database License (ODbL) 1.0",
    homepage: "https://openflights.org/data.php",
  },
  {
    id: "iana-zone1970",
    file: "zone1970.tab",
    url: "https://raw.githubusercontent.com/eggert/tz/main/zone1970.tab",
    name: "IANA tz database (zone to country table)",
    licence: "Public domain",
    homepage: "https://www.iana.org/time-zones",
  },
  {
    id: "iana-zone",
    file: "zone.tab",
    url: "https://raw.githubusercontent.com/eggert/tz/main/zone.tab",
    name: "IANA tz database (zone to country table)",
    licence: "Public domain",
    homepage: "https://www.iana.org/time-zones",
  },
] as const;

export const CACHE_DIR = ".cache/data-sources";
