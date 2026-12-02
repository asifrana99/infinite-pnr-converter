import type { IssueCode } from "../../types/pnr";

export interface IssueHelp {
  /** Short, friendly title for the UI. */
  title: string;
  /** What the agent can do to fix it. */
  hint: string;
  severity: "error" | "warning";
}

/** Friendly message + "fix it" hint for every issue code. The Record type makes this exhaustive. */
export const ISSUE_HELP: Record<IssueCode, IssueHelp> = {
  EMPTY_INPUT: {
    severity: "error",
    title: "Nothing to convert",
    hint: "Paste the itinerary lines from your GDS screen, or try a sample PNR.",
  },
  INPUT_TOO_LARGE: {
    severity: "error",
    title: "Input is too long",
    hint: "Paste only the passenger names and flight segment lines (under 20,000 characters).",
  },
  NO_SEGMENTS: {
    severity: "error",
    title: "No flights found",
    hint: 'Make sure the numbered flight lines (e.g. "1 EK 621 …") are included in what you paste.',
  },
  UNSUPPORTED_SEGMENT_LINE: {
    severity: "error",
    title: "Flight line not recognised",
    hint: "Check the highlighted line is complete, or choose the GDS manually. If it still fails, the layout is not supported yet.",
  },
  INVALID_DATE: {
    severity: "error",
    title: "Date not valid",
    hint: "Check the date on the highlighted line (format 12OCT).",
  },
  INVALID_TIME: {
    severity: "error",
    title: "Time not readable",
    hint: "Check the departure and arrival times on the highlighted line (0900 or 900A).",
  },
  UNKNOWN_AIRPORT: {
    severity: "warning",
    title: "Airport not in our database",
    hint: "Check the 3-letter code. The flight is shown, but local times cannot be converted and duration is not calculated.",
  },
  UNKNOWN_AIRLINE: {
    severity: "warning",
    title: "Airline not in our database",
    hint: "Check the 2-character airline code. The flight is shown with the code only.",
  },
  MANUAL_GDS_MISMATCH: {
    severity: "warning",
    title: "Selected GDS does not match",
    hint: "The flights were converted anyway. Switch the GDS selector back to Auto-detect if the label is wrong.",
  },
  GENERIC_FORMAT: {
    severity: "warning",
    title: "Format not identified (converted anyway)",
    hint: "The flights were read from their structure. Choose the GDS manually only if you want it shown on the badge.",
  },
  MIXED_FORMATS: {
    severity: "warning",
    title: "Mixed layouts",
    hint: "Lines look like they come from different systems. Paste from one GDS at a time.",
  },
  ARRIVAL_DATE_ASSUMED: {
    severity: "warning",
    title: "Arrival date assumed",
    hint: "The PNR did not print the arrival date. Check it and correct it if needed.",
  },
  SUSPICIOUS_DURATION: {
    severity: "warning",
    title: "Unusual flight time",
    hint: "The calculated duration looks wrong. Check the dates, times and airports on this line.",
  },
  DURATION_UNAVAILABLE: {
    severity: "warning",
    title: "Duration not available",
    hint: "An airport on this line is not in our database, so its time zone is unknown.",
  },
};
