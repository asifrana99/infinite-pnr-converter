"use client";

import type { Ref } from "react";
import type { Itinerary } from "@/types/itinerary";
import type { DisplayOptions, LayoutId } from "@/lib/display/options";
import type { AgencyProfile } from "@/lib/agency/profile";
import { DEFAULT_AGENCY, displayWebsite } from "@/lib/agency/profile";
import type { Corrections, SegmentCorrection } from "@/lib/pnr/corrections";
import { groupJourneys } from "@/lib/format/journeys";
import { connectionText } from "@/lib/format/segmentParts";
import { passengerDisplayName } from "@/lib/format/passengers";
import { showCounts, ticketLabels, travellerCounts } from "@/lib/format/tickets";
import { DISCLAIMER } from "@/lib/format/itineraryText";
import { SegmentCard } from "./SegmentCard";
import { ConnectionRow } from "./ConnectionRow";
import { ItineraryTable } from "./ItineraryTable";

interface Props {
  itinerary: Itinerary;
  options: DisplayOptions;
  agency: AgencyProfile;
  corrections: Corrections;
  onCorrect: (key: string, c: SegmentCorrection | null) => void;
  /** The element "Copy image" renders (header, flights, footer). */
  exportRef?: Ref<HTMLDivElement>;
}

export function ItineraryView({ itinerary: it, options: o, agency, corrections, onCorrect, exportRef }: Props) {
  const groups = groupJourneys(it);
  // Default brand without an uploaded logo: show the Infinite Journey logo (it contains the name).
  const brandLogo = !agency.logoDataUrl && agency.name.trim() === DEFAULT_AGENCY.name;
  const names = it.passengerDetails.map((p) => passengerDisplayName(p, { mask: o.maskNames }));
  const tickets = ticketLabels(it, o);
  const contact = [agency.phone.trim(), agency.website.trim() && displayWebsite(agency.website.trim())]
    .filter(Boolean)
    .join(" · ");
  const crossGroupWarnings = it.connections
    .filter((c) => !groups.some((g) => g.segmentIndexes.includes(c.fromIndex) && g.segmentIndexes.includes(c.toIndex)))
    .map((c) => (c.kind !== "stopover" ? connectionText(c, it, o) : null))
    .filter((t) => t?.tone === "warning");

  /** Flight cards grouped by journey, with connection rows: the line layouts, and the Table layout on small screens. */
  const cards = (layout: Exclude<LayoutId, "table">) =>
    groups.map((g, gi) => (
      <section key={gi} aria-label={g.label ?? "Flights"} className="space-y-0">
        {g.label && <h3 className="mb-2 text-sm font-semibold tracking-wide text-brand uppercase">{g.label}</h3>}
        {g.segmentIndexes.map((i, k) => {
          const s = it.segments[i];
          const c = k ? it.connections.find((x) => x.toIndex === i) : undefined;
          const t = c ? connectionText(c, it, o) : null;
          return (
            <div key={s.index}>
              {t && <ConnectionRow text={t} />}
              <SegmentCard
                segment={s}
                options={o}
                layout={layout}
                hasCorrection={!!corrections[s.sourceKey]}
                onCorrect={(corr) => onCorrect(s.sourceKey, corr)}
              />
            </div>
          );
        })}
      </section>
    ));

  return (
    <div ref={exportRef} className="space-y-4" data-itinerary-export>
      <header className="flex flex-wrap items-start justify-between gap-3 rounded-xl bg-navy p-4 text-white">
        <div className="flex min-w-0 items-center gap-3">
          {agency.logoDataUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- local data URL chosen by the agent
            <img src={agency.logoDataUrl} alt="" className="h-10 w-auto max-w-32 rounded bg-white object-contain p-1" />
          )}
          {brandLogo && (
            // eslint-disable-next-line @next/next/no-img-element -- static logo
            <img
              src="/brand/infinite-journey-logo-white.png"
              alt="Infinite Journey"
              width={264}
              height={157}
              className="h-14 w-auto shrink-0"
            />
          )}
          <div className="min-w-0">
            {agency.name.trim() && !brandLogo && (
              <p className="text-lg font-semibold [overflow-wrap:anywhere]">{agency.name}</p>
            )}
            {contact && <p className="text-sm text-blue-100 [overflow-wrap:anywhere]">{contact}</p>}
          </div>
        </div>
        <div className="text-sm sm:text-right">
          <p className="font-semibold tracking-wide uppercase">Flight itinerary</p>
          {it.recordLocator && (
            <p className="text-blue-100">
              Booking reference <span className="font-mono font-semibold text-white">{it.recordLocator}</span>
            </p>
          )}
        </div>
      </header>

      {names.length > 0 && (
        <p className="text-sm text-slate-700 [overflow-wrap:anywhere]">
          <span className="font-medium text-navy">{names.length > 1 ? "Passengers" : "Passenger"}:</span>{" "}
          {names.join(", ")}
          {showCounts(it.passengerDetails) && (
            <span className="text-slate-500"> · {travellerCounts(it.passengerDetails)}</span>
          )}
        </p>
      )}
      {tickets.length > 0 && (
        <p className="text-sm text-slate-700 [overflow-wrap:anywhere]">
          <span className="font-medium text-navy">{tickets.length > 1 ? "E-tickets" : "E-ticket"}:</span>{" "}
          <span className="font-mono">{tickets.join("; ")}</span>
        </p>
      )}

      {o.layout === "table" ? (
        <>
          {/* Laptop, desktop and print: the table (fits the panel, no sideways scrolling). */}
          <div className="hidden lg:block print:block">
            <ItineraryTable itinerary={it} groups={groups} options={o} />
          </div>
          {/* Tablet and phone: the same flights as stacked cards. */}
          <div className="space-y-4 lg:hidden print:hidden">{cards("three-lines")}</div>
        </>
      ) : (
        cards(o.layout)
      )}

      {(o.layout === "table"
        ? it.connections.map((c) => connectionText(c, it, o)).filter((t) => t?.tone === "warning")
        : crossGroupWarnings
      ).map((t, i) => t && <ConnectionRow key={i} text={t} />)}

      {agency.note.trim() && (
        <p className="rounded-lg border border-brand/20 bg-brand-50 p-3 text-sm whitespace-pre-line text-slate-800 [overflow-wrap:anywhere]">
          <span className="font-medium text-navy">Note: </span>
          {agency.note.trim()}
        </p>
      )}
      <footer className="rounded-lg border-t-2 border-navy/80 pt-2 text-xs text-slate-600">
        {(agency.name.trim() || contact) && (
          <p className="font-medium text-navy [overflow-wrap:anywhere]">
            {[agency.name.trim(), contact].filter(Boolean).join(" · ")}
          </p>
        )}
        <p>{DISCLAIMER}</p>
      </footer>
    </div>
  );
}
