import type { Itinerary } from "../../types/itinerary";
import type { Passenger } from "../../types/pnr";
import type { DisplayOptions } from "../display/options";
import { passengerDisplayName } from "./passengers";

/** "2 adults, 1 child, 1 infant"; "" when there are no passengers. */
export function travellerCounts(list: Passenger[]): string {
  const n = (t: Passenger["type"]) => list.filter((p) => p.type === t).length;
  const part = (count: number, one: string, many: string) => (count ? `${count} ${count === 1 ? one : many}` : "");
  return [
    part(n("adult"), "adult", "adults"),
    part(n("child"), "child", "children"),
    part(n("infant"), "infant", "infants"),
  ]
    .filter(Boolean)
    .join(", ");
}

/** Counts are worth showing when there is more than one traveller or anyone is a child or infant. */
export const showCounts = (list: Passenger[]) => list.length > 1 || list.some((p) => p.type !== "adult");

/**
 * Ticket numbers as display strings, with the passenger's name when the ticket line names them ("/P2").
 * The fare is added only when the agent switches on "Show fare".
 */
export function ticketLabels(it: Itinerary, o: DisplayOptions): string[] {
  if (!o.tickets) return [];
  return it.tickets.map((t) => {
    const pax =
      t.passengerRef !== undefined
        ? it.passengerDetails.find(
            (p) => p.ref === t.passengerRef && (t.kind === "INF" ? p.type === "infant" : p.type !== "infant"),
          )
        : undefined;
    const who = pax
      ? ` (${passengerDisplayName(pax, { mask: o.maskNames, title: false })})`
      : t.kind === "INF"
        ? " (infant)"
        : "";
    const fare = o.fare && t.fare ? ` · Fare ${t.fare.currency} ${t.fare.amount.toLocaleString("en")}` : "";
    return `${t.number}${who}${fare}`;
  });
}
