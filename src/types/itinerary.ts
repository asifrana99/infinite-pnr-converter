import type { CorrectableField, GdsDetectionResult, ParseIssue, ParseNote, Passenger, Ticket } from "./pnr";
import type { Cabin } from "../lib/pnr/classes";
import type { StatusFamily } from "../lib/pnr/statuses";
import type { Airport } from "./airport";

export type { Airport } from "./airport";
export type { Airline } from "./airline";

export type ArrivalDateSource = "explicit" | "same-day" | "rolled-forward";

export interface ItinerarySegment {
  index: number;
  airlineCode: string;
  airlineName?: string;
  flightNumber: string;
  bookingClass?: string;
  /** Typical cabin for the booking class (varies by airline; label it so). */
  cabin?: Cabin;
  status: string;
  statusFamily: StatusFamily;
  seats: number;
  origin: string;
  destination: string;
  originAirport?: Airport;
  destinationAirport?: Airport;
  departureDate: string; // local to origin: YYYY-MM-DD
  departureTime: string; // HH:mm
  arrivalDate?: string; // local to destination
  arrivalTime: string;
  arrivalDateSource: ArrivalDateSource;
  arrivalDateUncertain: boolean;
  durationMinutes?: number; // calculated from UTC instants
  departureUtc?: string;
  arrivalUtc?: string;
  aircraftCode?: string;
  codeshare: boolean;
  operatedBy?: string;
  /** GK: passive segment, not a live booking. */
  passive: boolean;
  /** Only when printed in the input; never guessed. */
  departureTerminal?: string;
  arrivalTerminal?: string;
  baggage?: string;
  meal?: string;
  /** Fields corrected by hand by the agent; shown as "edited". */
  corrected: CorrectableField[];
  /** Key that identifies this segment's source line, for corrections. */
  sourceKey: string;
  notes: string[];
}

export interface Connection {
  fromIndex: number;
  toIndex: number;
  airportCode: string;
  airportName?: string;
  minutes?: number;
  kind: "connection" | "stopover" | "impossible" | "airport-change" | "unknown";
  overnight: boolean;
  /** An ARNK surface segment was listed between these flights. */
  surfaceSegment: boolean;
  /** Terminal data is not in the datasets yet, so it is never guessed. */
  terminalChange: "unknown";
  notes: string[];
}

export interface Itinerary {
  gds: GdsDetectionResult;
  passengers: string[];
  passengerDetails: Passenger[];
  tickets: Ticket[];
  recordLocator?: string;
  baggage?: string;
  segments: ItinerarySegment[];
  connections: Connection[];
  errors: ParseIssue[];
  warnings: ParseIssue[];
  notes: ParseNote[];
}
