export interface Airline {
  iata: string;
  icao?: string;
  name: string;
  callsign?: string;
  country?: string;
  countryCode?: string;
  website?: string;
  /** "curated" = from data/airline-overrides.json; "openflights" = OpenFlights (ODbL), active flag only. */
  source?: "openflights" | "curated";
  /** Date the curated record was last reviewed (curated records only). */
  verifiedAt?: string;
}
