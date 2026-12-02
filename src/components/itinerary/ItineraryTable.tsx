import { Fragment } from "react";
import type { Itinerary } from "@/types/itinerary";
import type { DisplayOptions } from "@/lib/display/options";
import type { JourneyGroup } from "@/lib/format/journeys";
import { connectionText, segmentParts } from "@/lib/format/segmentParts";
import { AirlineBadge } from "@/components/airlines/AirlineBadge";
import { StatusBadge } from "./StatusBadge";

/**
 * Table layout for laptop, desktop and print. Fits the panel with no sideways scrolling: every cell wraps,
 * whole words wrap (hyphenated where needed, never cut mid-word), padding is tight, and per-flight extras (aircraft, operated by, baggage, terminals, meal) sit under the
 * flight instead of adding columns. Connection times are shown between flights.
 */
export function ItineraryTable({
  itinerary,
  groups,
  options: o,
}: {
  itinerary: Itinerary;
  groups: JourneyGroup[];
  options: DisplayOptions;
}) {
  const cols = 6 + Number(o.duration) + Number(o.cabin !== "off") + Number(o.status);
  const th = "px-1.5 py-2 text-left align-bottom text-[11px] font-semibold text-slate-600 uppercase";
  const td = "px-1.5 py-2.5 align-top text-[13px] leading-snug text-slate-800 break-words hyphens-auto";
  const assumed = itinerary.segments.some((s) => s.arrivalDateUncertain);
  return (
    <div className="rounded-xl border bg-white shadow-sm">
      <table className="w-full table-auto border-collapse">
        <caption className="sr-only">Flights</caption>
        <thead className="border-b bg-surface">
          <tr>
            <th scope="col" className={th}>
              Flight
            </th>
            <th scope="col" className={th}>
              Date
            </th>
            <th scope="col" className={th}>
              From
            </th>
            <th scope="col" className={th}>
              Departs
            </th>
            <th scope="col" className={th}>
              To
            </th>
            <th scope="col" className={th}>
              Arrives
            </th>
            {o.duration && (
              <th scope="col" className={th}>
                Duration
              </th>
            )}
            {o.cabin !== "off" && (
              <th scope="col" className={th}>
                {o.cabin === "cabin" ? "Cabin" : "Class"}
              </th>
            )}
            {o.status && (
              <th scope="col" className={th}>
                Status
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {groups.map((g, gi) => (
            <Fragment key={gi}>
              {g.label && (
                <tr className="bg-brand-50/60">
                  <th
                    scope="colgroup"
                    colSpan={cols}
                    className="px-2 py-1.5 text-left text-xs font-semibold text-brand"
                  >
                    {g.label}
                  </th>
                </tr>
              )}
              {g.segmentIndexes.map((i, k) => {
                const s = itinerary.segments[i];
                const p = segmentParts(s, o);
                const c = k ? itinerary.connections.find((x) => x.toIndex === i) : undefined;
                const t = c ? connectionText(c, itinerary, o) : null;
                return (
                  <Fragment key={s.index}>
                    {t && (
                      <tr>
                        <td
                          colSpan={cols}
                          className={`border-b px-2 py-1.5 text-xs ${t.tone === "warning" ? "text-orange-900" : "text-slate-600"}`}
                        >
                          {t.text}
                        </td>
                      </tr>
                    )}
                    <tr className="border-b last:border-0">
                      <td className={td}>
                        <div className="flex items-start gap-2">
                          {o.airlineLogo && <AirlineBadge code={s.airlineCode} name={s.airlineName} size="sm" />}
                          <div className="min-w-0">
                            <span className="font-medium text-navy">{p.airlineFlight}</span>
                            {p.extras.length > 0 && (
                              <span className="mt-0.5 block text-xs text-slate-600">{p.extras.join(" · ")}</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className={td}>{p.date}</td>
                      <td className={td}>{p.from}</td>
                      <td className={td}>{p.dep}</td>
                      <td className={td}>{p.to}</td>
                      <td className={td}>
                        {p.arr}
                        {p.plus && <sup className="ml-0.5 font-semibold text-brand">{p.plus}</sup>}
                        {p.arrDate && <span className="block text-xs text-slate-600">{p.arrDate}</span>}
                        {s.arrivalDateUncertain && (
                          <span className="text-orange-700" title="Arrival date assumed">
                            *
                          </span>
                        )}
                      </td>
                      {o.duration && <td className={td}>{p.duration ?? "–"}</td>}
                      {o.cabin !== "off" && <td className={td}>{p.cabin ?? "–"}</td>}
                      {o.status && (
                        <td className={td}>
                          <StatusBadge code={s.status} family={s.statusFamily} compact />
                        </td>
                      )}
                    </tr>
                  </Fragment>
                );
              })}
            </Fragment>
          ))}
        </tbody>
      </table>
      {assumed && (
        <p className="border-t px-2 py-2 text-xs text-orange-900">
          * Arrival date assumed. Switch to a line layout to check and edit it.
        </p>
      )}
    </div>
  );
}
