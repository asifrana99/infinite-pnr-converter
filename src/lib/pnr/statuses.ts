/** Segment status codes as printed in GDS displays, grouped into families for display colour. */
export type StatusFamily = "confirmed" | "reconfirmed" | "waitlisted" | "cancelled" | "passive" | "unknown";

export interface StatusInfo {
  code: string;
  family: StatusFamily;
  label: string;
}

const T: [string, StatusFamily, string][] = [
  ["HK", "confirmed", "Holds confirmed"],
  ["KK", "confirmed", "Confirmed by airline"],
  ["HS", "confirmed", "Have sold (confirmed)"],
  ["SS", "confirmed", "Sold (confirmed)"],
  ["TK", "reconfirmed", "Schedule change, confirmed (new times)"],
  ["KL", "reconfirmed", "Confirmed from waitlist"],
  ["WK", "reconfirmed", "Was confirmed (schedule change)"],
  ["HL", "waitlisted", "Holds waitlist"],
  ["LL", "waitlisted", "Waitlisted"],
  ["WL", "waitlisted", "Waitlisted"],
  ["NN", "waitlisted", "Need (requested, not yet confirmed)"],
  ["HN", "waitlisted", "Have requested (not yet confirmed)"],
  ["PN", "waitlisted", "Pending (not yet confirmed)"],
  ["UN", "cancelled", "Unable: flight not operating"],
  ["UC", "cancelled", "Unable to confirm"],
  ["US", "cancelled", "Unable to sell"],
  ["HX", "cancelled", "Cancelled"],
  ["NO", "cancelled", "No action taken"],
  ["GK", "passive", "Passive segment (not a live booking)"],
];

export const STATUS_TABLE: Readonly<Record<string, StatusInfo>> = Object.fromEntries(
  T.map(([code, family, label]) => [code, { code, family, label }]),
);

/** Look up a status code; unknown codes are returned with family "unknown", never guessed. */
export function statusInfo(code: string): StatusInfo {
  const c = code.toUpperCase();
  return STATUS_TABLE[c] ?? { code: c, family: "unknown", label: "Status code not in our reference table" };
}
