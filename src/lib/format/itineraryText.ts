import type { Itinerary } from "../../types/itinerary";
import type { DisplayOptions } from "../display/options";
import type { AgencyProfile } from "../agency/profile";
import { displayWebsite } from "../agency/profile";
import { connectionText, segmentLines, segmentParts, type SegmentParts } from "./segmentParts";
import { groupJourneys } from "./journeys";
import { passengerDisplayName } from "./passengers";
import { showCounts, ticketLabels, travellerCounts } from "./tickets";

export const DISCLAIMER =
  "Times are local to each airport. Verify flight details with the airline or issuing agency before travel.";

function tableText(rows: { label?: string; parts: SegmentParts[] }[], o: DisplayOptions): string[] {
  const head = ["Flight", "Date", "From", "Depart", "To", "Arrive"];
  if (o.duration) head.push("Duration");
  if (o.cabin !== "off") head.push(o.cabin === "cabin" ? "Cabin" : "Class");
  if (o.status) head.push("Status");
  const row = (p: SegmentParts) => {
    const r = [
      p.airlineFlight,
      p.date,
      p.from,
      p.dep,
      p.to,
      `${p.arr}${p.plus ? ` ${p.plus}` : ""}${p.arrivalAssumed ? "*" : ""}`,
    ];
    if (o.duration) r.push(p.duration ?? "-");
    if (o.cabin !== "off") r.push(p.cabin ?? "-");
    if (o.status) r.push(p.status ?? "-");
    return r;
  };
  const body = rows.flatMap((g) => g.parts.map(row));
  const widths = head.map((h, i) => Math.max(h.length, ...body.map((r) => r[i].length)));
  const fmt = (r: string[]) =>
    r
      .map((c, i) => c.padEnd(widths[i]))
      .join("  ")
      .trimEnd();
  const out = [fmt(head), widths.map((w) => "-".repeat(w)).join("  ")];
  for (const g of rows) {
    if (g.label) out.push(g.label);
    out.push(...g.parts.map((p) => fmt(row(p))));
  }
  if (rows.some((g) => g.parts.some((p) => p.arrivalAssumed))) out.push("* arrival date assumed");
  return out;
}

/** Plain-text itinerary used for Copy and .txt download (and shown in the Text view). */
export function formatItineraryText(it: Itinerary, o: DisplayOptions, agency: AgencyProfile): string {
  const out: string[] = [];
  if (agency.name.trim()) out.push(agency.name.trim().toUpperCase());
  out.push("Flight itinerary");
  if (it.recordLocator) out.push(`Booking reference: ${it.recordLocator}`);
  if (it.passengerDetails.length) {
    const names = it.passengerDetails.map((p) => passengerDisplayName(p, { mask: o.maskNames }));
    out.push(`${names.length > 1 ? "Passengers" : "Passenger"}: ${names.join(", ")}`);
    if (showCounts(it.passengerDetails)) out.push(`Travellers: ${travellerCounts(it.passengerDetails)}`);
  }
  const tickets = ticketLabels(it, o);
  if (tickets.length) out.push(`${tickets.length > 1 ? "E-tickets" : "E-ticket"}: ${tickets.join("; ")}`);
  out.push("");

  const groups = groupJourneys(it);
  if (o.layout === "table") {
    out.push(
      ...tableText(
        groups.map((g) => ({ label: g.label, parts: g.segmentIndexes.map((i) => segmentParts(it.segments[i], o)) })),
        o,
      ),
    );
    for (const c of it.connections) {
      const t = connectionText(c, it, o);
      if (t?.tone === "warning") out.push(`Note: ${t.text}`);
    }
  } else {
    groups.forEach((g, gi) => {
      if (gi) out.push("");
      if (g.label) out.push(g.label);
      g.segmentIndexes.forEach((i, k) => {
        if (k) {
          const c = it.connections.find((x) => x.toIndex === i);
          const t = c && connectionText(c, it, o);
          if (t) out.push(t.text);
        }
        out.push(...segmentLines(segmentParts(it.segments[i], o), o.layout as Exclude<typeof o.layout, "table">));
      });
    });
    // Airport changes between journeys are still worth flagging.
    for (const c of it.connections) {
      const sameGroup = groups.some(
        (g) => g.segmentIndexes.includes(c.fromIndex) && g.segmentIndexes.includes(c.toIndex),
      );
      const t = !sameGroup && c.kind !== "stopover" ? connectionText(c, it, o) : null;
      if (t?.tone === "warning") out.push(`Note: ${t.text}`);
    }
  }

  out.push("");
  if (agency.note.trim()) out.push(`Note: ${agency.note.trim()}`, "");
  const contact = [
    agency.name.trim(),
    agency.phone.trim(),
    agency.website.trim() && displayWebsite(agency.website.trim()),
  ];
  if (contact.some(Boolean)) out.push(contact.filter(Boolean).join(" · "));
  out.push(DISCLAIMER);
  return out.join("\n");
}

/** Itinerary_{PNR or first departure date}.txt */
export function itineraryFileName(it: Itinerary, ext: "txt" | "pdf" | "png"): string {
  const id = it.recordLocator ?? it.segments[0]?.departureDate ?? "itinerary";
  return `Itinerary_${id.replace(/[^A-Za-z0-9-]/g, "")}.${ext}`;
}
