"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import type { ItinerarySegment } from "@/types/itinerary";
import type { SegmentCorrection } from "@/lib/pnr/corrections";
import { validateCorrection } from "@/lib/pnr/corrections";
import { dayDiff, formatDate } from "@/lib/format/dates";

interface Props {
  segment: ItinerarySegment;
  hasCorrection: boolean;
  onSave: (c: SegmentCorrection) => void;
  onUndo: () => void;
  onClose: () => void;
}

const addDays = (iso: string, n: number) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};
const inputCls =
  "h-10 w-full rounded-lg border border-input bg-white px-3 text-sm uppercase outline-none focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-brand/25 aria-invalid:border-red-500";

/** Inline correction form: airports, times, arrival day. Recalculates the itinerary on save. */
export function SegmentEditor({ segment: s, hasCorrection, onSave, onUndo, onClose }: Props) {
  const id = useId();
  const currentOffset = s.arrivalDate ? dayDiff(s.departureDate, s.arrivalDate) : 0;
  const [v, setV] = useState({
    origin: s.origin,
    destination: s.destination,
    depTime: s.departureTime,
    arrTime: s.arrivalTime,
    arrDayOffset: currentOffset,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const save = () => {
    const c: SegmentCorrection = {};
    if (v.origin.toUpperCase() !== s.origin) c.origin = v.origin.trim().toUpperCase();
    if (v.destination.toUpperCase() !== s.destination) c.destination = v.destination.trim().toUpperCase();
    if (v.depTime !== s.departureTime) c.depTime = v.depTime;
    if (v.arrTime !== s.arrivalTime) c.arrTime = v.arrTime;
    // Saving with an assumed arrival day confirms it, which removes the "assumed" flag.
    if (v.arrDayOffset !== currentOffset || s.arrivalDateUncertain) c.arrDayOffset = v.arrDayOffset;
    const e = validateCorrection(c);
    setErrors(e);
    if (!Object.keys(e).length) onSave(c);
  };

  const field = (key: "origin" | "destination" | "depTime" | "arrTime", label: string, hint: string) => (
    <div>
      <label htmlFor={`${id}-${key}`} className="mb-1 block text-xs font-medium text-slate-700">
        {label}
      </label>
      <input
        id={`${id}-${key}`}
        value={v[key]}
        onChange={(e) => setV({ ...v, [key]: e.target.value })}
        inputMode={key.endsWith("Time") ? "numeric" : "text"}
        maxLength={key.endsWith("Time") ? 5 : 3}
        aria-invalid={!!errors[key]}
        aria-describedby={`${id}-${key}-hint`}
        className={inputCls}
      />
      <p id={`${id}-${key}-hint`} className={`mt-1 text-xs ${errors[key] ? "text-red-700" : "text-slate-500"}`}>
        {errors[key] ?? hint}
      </p>
    </div>
  );

  return (
    <form
      data-export-exclude
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="mt-3 rounded-lg border border-brand/20 bg-brand-50/60 p-3 print:hidden"
      aria-label={`Correct flight ${s.airlineCode} ${s.flightNumber}`}
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {field("origin", "From", "Airport code")}
        {field("destination", "To", "Airport code")}
        {field("depTime", "Departs", "24h, e.g. 09:30")}
        {field("arrTime", "Arrives", "24h, local time")}
      </div>
      <div className="mt-3">
        <label htmlFor={`${id}-day`} className="mb-1 block text-xs font-medium text-slate-700">
          Arrival date
        </label>
        <select
          id={`${id}-day`}
          value={v.arrDayOffset}
          onChange={(e) => setV({ ...v, arrDayOffset: Number(e.target.value) })}
          className="h-10 w-full rounded-lg border border-input bg-white px-3 text-sm outline-none focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-brand/25 sm:w-auto"
        >
          {[-1, 0, 1, 2, 3].map((n) => (
            <option key={n} value={n}>
              {formatDate(addDays(s.departureDate, n))} ({n === 0 ? "same day" : n > 0 ? `+${n}` : `${n}`})
            </option>
          ))}
        </select>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="submit" className="h-9 bg-brand px-3 text-white hover:bg-brand/90">
          Save and recalculate
        </Button>
        <Button type="button" variant="outline" className="h-9 px-3" onClick={onClose}>
          Cancel
        </Button>
        {hasCorrection && (
          <Button type="button" variant="ghost" className="h-9 px-3" onClick={onUndo}>
            Undo my edits
          </Button>
        )}
      </div>
    </form>
  );
}
