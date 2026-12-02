import type { Itinerary } from "../../types/itinerary";
import type { DisplayOptions } from "../display/options";
import type { AgencyProfile } from "../agency/profile";
import { displayWebsite } from "../agency/profile";
import { groupJourneys } from "./journeys";
import { passengerDisplayName } from "./passengers";
import { formatShortDate, formatTime } from "./dates";
import { connectionText } from "./segmentParts";
import { formatDuration } from "../aviation/timezones";
import { showCounts, ticketLabels, travellerCounts } from "./tickets";

/**
 * WhatsApp message in the format of build plan §11 (*bold* is WhatsApp markup).
 * It never claims a PDF is attached: a share link cannot carry files.
 */
export function whatsappMessage(it: Itinerary, o: DisplayOptions, agency: AgencyProfile): string {
  const out: string[] = [];
  const name = agency.name.trim();
  if (name) out.push(`✈️ *${name.toUpperCase()}*`);
  out.push("*FLIGHT ITINERARY*", "");
  if (it.passengerDetails.length) {
    const names = it.passengerDetails.map((p) => passengerDisplayName(p, { mask: o.maskNames, title: false }));
    out.push(`${names.length > 1 ? "Passengers" : "Passenger"}: ${names.join(", ")}`);
    if (showCounts(it.passengerDetails)) out.push(`Travellers: ${travellerCounts(it.passengerDetails)}`);
  }
  const tickets = ticketLabels(it, o);
  if (tickets.length) out.push(`${tickets.length > 1 ? "E-tickets" : "E-ticket"}: ${tickets.join("; ")}`);
  if (it.recordLocator) out.push(`Booking reference: ${it.recordLocator}`);
  if (it.passengerDetails.length || it.recordLocator || tickets.length) out.push("");

  const time = (hhmm: string) => formatTime(hhmm, o.clock12h);
  for (const g of groupJourneys(it)) {
    if (g.label) out.push(`*${g.label}*`, "");
    for (const i of g.segmentIndexes) {
      const s = it.segments[i];
      const from = s.originAirport?.city ?? s.origin,
        to = s.destinationAirport?.city ?? s.destination;
      out.push(`${from} → ${to}`);
      out.push(`Airline: ${(o.airlineName && s.airlineName) || s.airlineCode}`);
      out.push(`Flight: ${s.airlineCode} ${s.flightNumber}`);
      out.push(`Departure: ${formatShortDate(s.departureDate)}, ${time(s.departureTime)}`);
      out.push(
        `Arrival: ${formatShortDate(s.arrivalDate ?? s.departureDate)}, ${time(s.arrivalTime)}${
          s.arrivalDateUncertain ? " (date assumed, please confirm)" : ""
        }`,
      );
      if (o.duration && s.durationMinutes !== undefined) out.push(`Duration: ${formatDuration(s.durationMinutes)}`);
      if (o.operatedBy && s.operatedBy) out.push(`Operated by: ${s.operatedBy}`);
      if (o.baggage && s.baggage) out.push(`Baggage: ${s.baggage}`);
      if (s.passive) out.push("Note: passive segment, not a live booking");
      out.push("");
    }
  }
  const warnings = it.connections.map((c) => connectionText(c, it, o)).filter((t) => t?.tone === "warning");
  if (warnings.length) out.push(...warnings.map((t) => `⚠️ ${t!.text}`), "");
  if (agency.note.trim()) out.push(`Note: ${agency.note.trim()}`, "");
  const contact = [agency.phone.trim(), agency.website.trim() && displayWebsite(agency.website.trim())].filter(Boolean);
  if (contact.length) out.push("For bookings and assistance:", ...contact);
  while (out[out.length - 1] === "") out.pop();
  return out.join("\n");
}

/**
 * Client number -> wa.me digits (country code, no +). Pakistani local numbers (03xx…) get 92.
 * Returns null when it is not a plausible international number.
 */
export function normalizeWhatsAppNumber(input: string): string | null {
  let d = input.replace(/[\s().-]/g, "");
  if (!d) return null;
  if (d.startsWith("+")) d = d.slice(1);
  else if (d.startsWith("00")) d = d.slice(2);
  else if (/^03\d{9}$/.test(d)) d = `92${d.slice(1)}`;
  return /^[1-9]\d{9,14}$/.test(d) ? d : null;
}

/** https://wa.me/?text=… or https://wa.me/{number}?text=… */
export function whatsappUrl(message: string, number?: string | null): string {
  return `https://wa.me/${number ?? ""}?text=${encodeURIComponent(message)}`;
}
