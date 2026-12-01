import type { Itinerary } from "@/types/itinerary";
import type { DisplayOptions } from "@/lib/display/options";
import type { JourneyGroup } from "@/lib/format/journeys";
import { segmentParts } from "@/lib/format/segmentParts";
import { AirlineBadge } from "@/components/airlines/AirlineBadge";
import { StatusBadge } from "./StatusBadge";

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
  const th = "px-3 py-2 text-left text-xs font-semibold tracking-wide text-slate-600 uppercase";
  const td = "px-3 py-2.5 align-top text-sm text-slate-800";
  const assumed = itinerary.segments.some((s) => s.arrivalDateUncertain);
  return (
    <div className="overflow-x-auto rounded-xl border bg-white shadow-sm">
      <table className="w-full min-w-[640px] border-collapse">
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
          {groups.flatMap((g, gi) => [
            g.label ? (
              <tr key={`g${gi}`} className="bg-brand-50/60">
                <th scope="colgroup" colSpan={cols} className="px-3 py-1.5 text-left text-xs font-semibold text-brand">
                  {g.label}
                </th>
              </tr>
            ) : null,
            ...g.segmentIndexes.map((i) => {
              const s = itinerary.segments[i];
              const p = segmentParts(s, o);
              return (
                <tr key={s.index} className="border-b last:border-0">
                  <td className={td}>
                    <div className="flex items-center gap-2">
                      {o.airlineLogo && <AirlineBadge code={s.airlineCode} name={s.airlineName} size="sm" />}
                      <span className="font-medium text-navy">{p.airlineFlight}</span>
                    </div>
                  </td>
                  <td className={`${td} whitespace-nowrap`}>{p.date}</td>
                  <td className={td}>{p.from}</td>
                  <td className={`${td} whitespace-nowrap`}>{p.dep}</td>
                  <td className={td}>{p.to}</td>
                  <td className={`${td} whitespace-nowrap`}>
                    {p.arr}
                    {p.plus && <sup className="ml-0.5 font-semibold text-brand">{p.plus}</sup>}
                    {s.arrivalDateUncertain && (
                      <span className="text-orange-700" title="Arrival date assumed">
                        *
                      </span>
                    )}
                  </td>
                  {o.duration && <td className={`${td} whitespace-nowrap`}>{p.duration ?? "–"}</td>}
                  {o.cabin !== "off" && <td className={td}>{p.cabin ?? "–"}</td>}
                  {o.status && (
                    <td className={td}>
                      <StatusBadge code={s.status} family={s.statusFamily} />
                    </td>
                  )}
                </tr>
              );
            }),
          ])}
        </tbody>
      </table>
      {assumed && (
        <p className="border-t px-3 py-2 text-xs text-orange-900">
          * Arrival date assumed. Switch to a line layout to check and edit it.
        </p>
      )}
    </div>
  );
}
