"use client";

import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { DEFAULT_DISPLAY_OPTIONS, type DisplayOptions } from "@/lib/display/options";
import { CABIN_DISCLAIMER } from "@/lib/pnr/classes";

type BoolKey = {
  [K in keyof DisplayOptions]: DisplayOptions[K] extends boolean ? K : never;
}[keyof DisplayOptions];

const TOGGLES: { key: BoolKey; label: string; hint?: string }[] = [
  { key: "airlineName", label: "Airline name" },
  { key: "airlineLogo", label: "Airline badge" },
  { key: "duration", label: "Flight duration" },
  { key: "transitTime", label: "Connection times" },
  { key: "status", label: "Booking status" },
  { key: "clock12h", label: "12-hour clock" },
  { key: "timeZone", label: "Time zone (GMT offset)" },
  { key: "operatedBy", label: "Operated by", hint: "When the PNR shows it" },
  { key: "aircraft", label: "Aircraft type", hint: "When the PNR shows it" },
  { key: "baggage", label: "Baggage", hint: "When the PNR shows it" },
  { key: "maskNames", label: "Mask passenger names" },
  { key: "tickets", label: "Ticket numbers", hint: "When the PNR has ticket lines" },
  { key: "fare", label: "Show fare", hint: "From ticket lines; off by default" },
];

export function DisplayOptionsPanel({
  options,
  onChange,
}: {
  options: DisplayOptions;
  onChange: (p: Partial<DisplayOptions>) => void;
}) {
  return (
    <details className="group rounded-xl border bg-white shadow-sm">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-navy outline-none focus-visible:ring-3 focus-visible:ring-brand/25 [&::-webkit-details-marker]:hidden">
        <SlidersHorizontal className="size-4" aria-hidden /> Display options
        <span className="ml-auto text-xs font-normal text-slate-500 group-open:hidden">Show</span>
        <span className="ml-auto hidden text-xs font-normal text-slate-500 group-open:inline">Hide</span>
      </summary>
      <div className="border-t px-4 py-4">
        <fieldset>
          <legend className="sr-only">Show in the itinerary</legend>
          <div className="grid grid-cols-1 gap-x-4 gap-y-2.5 sm:grid-cols-2">
            {TOGGLES.map((t) => (
              <label key={t.key} className="flex items-start gap-2.5 text-sm text-slate-800">
                <input
                  type="checkbox"
                  checked={options[t.key]}
                  onChange={(e) => onChange({ [t.key]: e.target.checked })}
                  className="mt-0.5 size-4 accent-brand"
                />
                <span>
                  {t.label}
                  {t.hint && <span className="block text-xs text-slate-500">{t.hint}</span>}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="mt-4">
          <label htmlFor="cabin-select" className="mb-1 block text-sm font-medium text-slate-800">
            Cabin
          </label>
          <select
            id="cabin-select"
            value={options.cabin}
            onChange={(e) => onChange({ cabin: e.target.value as DisplayOptions["cabin"] })}
            className="h-9 rounded-lg border border-input bg-white px-3 text-sm outline-none focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-brand/25"
          >
            <option value="cabin">Cabin and class, e.g. Economy (K)</option>
            <option value="class">Booking class only, e.g. Class K</option>
            <option value="off">Hide</option>
          </select>
          <p className="mt-1 text-xs text-slate-500">{CABIN_DISCLAIMER}</p>
        </div>
        <div className="mt-4 flex items-center justify-between gap-2 border-t pt-3">
          <p className="text-xs text-slate-500">Saved on this device.</p>
          <button
            type="button"
            onClick={() => onChange(DEFAULT_DISPLAY_OPTIONS)}
            className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-brand outline-none hover:bg-brand-50 focus-visible:ring-3 focus-visible:ring-brand/25"
          >
            <RotateCcw className="size-3.5" aria-hidden /> Reset
          </button>
        </div>
      </div>
    </details>
  );
}
