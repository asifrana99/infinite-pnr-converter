"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import type { ItinerarySegment } from "@/types/itinerary";
import type { DisplayOptions, LayoutId } from "@/lib/display/options";
import type { SegmentCorrection } from "@/lib/pnr/corrections";
import { segmentLines, segmentParts } from "@/lib/format/segmentParts";
import { AirlineBadge } from "@/components/airlines/AirlineBadge";
import { StatusBadge } from "./StatusBadge";
import { SegmentEditor } from "./SegmentEditor";

interface Props {
  segment: ItinerarySegment;
  options: DisplayOptions;
  layout: Exclude<LayoutId, "table">;
  hasCorrection: boolean;
  onCorrect: (c: SegmentCorrection | null) => void;
}

const chip = "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium";

export function SegmentCard({ segment: s, options, layout, hasCorrection, onCorrect }: Props) {
  const [editing, setEditing] = useState(false);
  const parts = segmentParts(s, options);
  const lines = segmentLines(parts, layout, { inlineStatus: false });
  const unknown = [!s.originAirport && s.origin, !s.destinationAirport && s.destination].filter(Boolean);
  return (
    <article className="rounded-xl border bg-white p-4 shadow-sm" aria-label={`Flight ${parts.flight}`}>
      {/* On phones the status/Edit column wraps under the text so the flight details keep the full width. */}
      <div className="flex flex-wrap items-start gap-3 sm:flex-nowrap">
        {options.airlineLogo && <AirlineBadge code={s.airlineCode} name={s.airlineName} />}
        <div className="min-w-0 flex-1 space-y-0.5">
          {lines.map((l, i) => (
            <p
              key={i}
              className={`[overflow-wrap:anywhere] ${i === 0 ? "font-semibold text-navy" : "text-sm text-slate-700"}`}
            >
              {l}
            </p>
          ))}
          {(s.arrivalDateUncertain || unknown.length > 0 || s.corrected.length > 0 || parts.plusDays !== 0) && (
            <div className="flex flex-wrap gap-1.5 pt-2">
              {parts.plusDays !== 0 && (
                <span className={`${chip} border-brand/30 bg-brand-50 text-brand`}>
                  Arrives {parts.plus} day{Math.abs(parts.plusDays) === 1 ? "" : "s"}: {parts.arrDate}
                </span>
              )}
              {s.arrivalDateUncertain && (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className={`${chip} border-orange-300 bg-orange-50 text-orange-900 underline-offset-2 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-orange-300`}
                >
                  Arrival date assumed · check
                </button>
              )}
              {unknown.map((c) => (
                <span key={c as string} className={`${chip} border-orange-300 bg-orange-50 text-orange-900`}>
                  {c} not in our airport database
                </span>
              ))}
              {s.corrected.length > 0 && (
                <span className={`${chip} border-slate-300 bg-slate-100 text-slate-700`}>Edited by you</span>
              )}
            </div>
          )}
        </div>
        <div className="flex w-full shrink-0 items-center justify-between gap-2 border-t pt-2 sm:w-auto sm:flex-col sm:items-end sm:justify-start sm:border-0 sm:pt-0">
          {options.status && <StatusBadge code={s.status} family={s.statusFamily} />}
          <button
            type="button"
            onClick={() => setEditing((e) => !e)}
            aria-expanded={editing}
            data-export-exclude
            className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-brand print:hidden outline-none hover:bg-brand-50 focus-visible:ring-3 focus-visible:ring-brand/25"
          >
            <Pencil className="size-3.5" aria-hidden /> Edit
          </button>
        </div>
      </div>
      {editing && (
        <SegmentEditor
          segment={s}
          hasCorrection={hasCorrection}
          onSave={(c) => {
            onCorrect(c);
            setEditing(false);
          }}
          onUndo={() => {
            onCorrect(null);
            setEditing(false);
          }}
          onClose={() => setEditing(false)}
        />
      )}
    </article>
  );
}
