import type { Airline } from "../../types/itinerary";
/** SEED DATA ONLY. Swap in OpenFlights (ODbL) or a licensed feed using the same shape. No logos bundled. */
const SEED: Airline[] = [
  { iata: "EK", icao: "UAE", name: "Emirates", country: "United Arab Emirates" },
  { iata: "QR", icao: "QTR", name: "Qatar Airways", country: "Qatar" },
  { iata: "PK", icao: "PIA", name: "Pakistan International Airlines", country: "Pakistan" },
  { iata: "EY", icao: "ETD", name: "Etihad Airways", country: "United Arab Emirates" },
  { iata: "SV", icao: "SVA", name: "Saudia", country: "Saudi Arabia" },
  { iata: "FZ", icao: "FDB", name: "flydubai", country: "United Arab Emirates" },
  { iata: "TK", icao: "THY", name: "Turkish Airlines", country: "Türkiye" },
  { iata: "BA", icao: "BAW", name: "British Airways", country: "United Kingdom" },
  { iata: "GF", icao: "GFA", name: "Gulf Air", country: "Bahrain" },
  { iata: "WY", icao: "OMA", name: "Oman Air", country: "Oman" },
  { iata: "QF", icao: "QFA", name: "Qantas", country: "Australia" },
];
const byIata = new Map(SEED.map((a) => [a.iata, a]));
export const findAirline = (code: string) => byIata.get(code.toUpperCase());
export const allAirlines = () => SEED;
