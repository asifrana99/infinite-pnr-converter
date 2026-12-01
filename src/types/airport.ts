/** OurAirports size class. Closed airports are never shipped. */
export type AirportType = "large" | "medium" | "small" | "heliport" | "seaplane";

export interface Airport {
  iata: string;
  icao?: string;
  name: string;
  city: string;
  country: string;
  countryCode: string;
  lat?: number;
  lon?: number;
  /** IANA zone, validated with Intl at build time. */
  timeZone: string;
  type?: AirportType;
  scheduledService?: boolean;
}

export interface Country {
  code: string;
  name: string;
  slug: string;
  flag: string;
  airports: number;
  /** Large + medium airports (the ones that get a detail page). */
  majorAirports: number;
  airlines: number;
}
