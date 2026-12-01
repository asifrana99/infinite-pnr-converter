export type GdsId = "amadeus" | "sabre" | "galileo" | "worldspan";
export type GdsDetection = GdsId | "unknown" | "mixed";

export interface LocalTime {
  hour: number;
  minute: number;
}
export interface DayMonth {
  day: number;
  month: number;
}

/** One flight line as read from the PNR (no year, no airport data yet). */
export interface RawSegment {
  lineNumber: number;
  airlineCode: string;
  flightNumber: string;
  bookingClass?: string;
  date: DayMonth;
  origin: string;
  destination: string;
  status: string;
  seats: number;
  depTime: LocalTime;
  arrTime: LocalTime;
  /** Day offset printed next to the arrival time (e.g. +1, -1, #1), when present. */
  arrDayOffset?: number;
  /** Explicit arrival date printed in the line (some Amadeus layouts). */
  arrDate?: DayMonth;
  aircraftCode?: string;
  /** A `*` codeshare marker was printed next to the airline code. */
  codeshare?: boolean;
  /** From an "OPERATED BY ..." line or tail, verbatim (trimmed). */
  operatedBy?: string;
  /** Status GK (passive): booked outside the airline system; not a live seat. */
  passive?: boolean;
  /** Terminals only when printed in the input; never guessed. */
  departureTerminal?: string;
  arrivalTerminal?: string;
  /** Baggage allowance (e.g. "1PC", "23K") from a baggage line; best effort. */
  baggage?: string;
  /** An ARNK (surface / arrival-unknown) segment came right before this flight. */
  afterSurface?: boolean;
  /** Line numbers of continuation lines joined to this segment (wrapped copy-paste). */
  continuationLines?: number[];
  /** Fields the agent corrected by hand in the UI (see lib/pnr/corrections.ts). */
  corrected?: CorrectableField[];
  raw: string;
}

export type CorrectableField = "origin" | "destination" | "depTime" | "arrTime" | "arrDayOffset";

export type IssueCode =
  | "EMPTY_INPUT"
  | "INPUT_TOO_LARGE"
  | "NO_SEGMENTS"
  | "UNSUPPORTED_SEGMENT_LINE"
  | "INVALID_DATE"
  | "INVALID_TIME"
  | "UNKNOWN_AIRPORT"
  | "UNKNOWN_AIRLINE"
  | "MANUAL_GDS_MISMATCH"
  | "GENERIC_FORMAT"
  | "MIXED_FORMATS"
  | "ARRIVAL_DATE_ASSUMED"
  | "SUSPICIOUS_DURATION"
  | "DURATION_UNAVAILABLE";

export interface ParseIssue {
  code: IssueCode;
  message: string;
  line?: number;
}

/** Informational notes (not problems): skipped ARNK lines, passive segments, etc. */
export type ParseNoteKind = "surface-segment" | "passive-segment" | "baggage-unassigned";
export interface ParseNote {
  kind: ParseNoteKind;
  message: string;
  line?: number;
}

export type PassengerType = "adult" | "child" | "infant";
export interface Passenger {
  /** Name as printed, SURNAME/GIVEN TITLE (no masking at parse time). */
  name: string;
  surname?: string;
  givenName?: string;
  title?: string;
  type: PassengerType;
  line: number;
  /** For an infant: the name of the adult they travel with. */
  withAdult?: string;
}

export interface GdsDetectionResult {
  detected: GdsDetection;
  /** "likely" = every segment line matched that GDS's layout. Never "certain". */
  confidence: "likely" | "manual" | "none";
  note?: string;
}

export interface ParseResult {
  input: string;
  gds: GdsDetectionResult;
  segments: RawSegment[];
  /** Display names (kept for compatibility); see passengerDetails for types. */
  passengers: string[];
  passengerDetails: Passenger[];
  recordLocator?: string;
  /** Baggage line seen before any segment: applies to the booking as a whole (best effort). */
  baggage?: string;
  errors: ParseIssue[];
  warnings: ParseIssue[];
  notes: ParseNote[];
}

export interface LineResult {
  segment?: RawSegment;
  issue?: ParseIssue;
}
export interface GdsParser {
  id: GdsId;
  label: string;
  /** Honest support level: none of these is verified against a large real-world corpus. */
  support: "basic" | "experimental";
  parseLine(line: string, lineNumber: number): LineResult | null;
}
