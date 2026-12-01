"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Download, FileText, LayoutList } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Itinerary } from "@/types/itinerary";
import { LAYOUTS, type DisplayOptions, type LayoutId } from "@/lib/display/options";
import type { AgencyProfile } from "@/lib/agency/profile";
import type { Corrections, SegmentCorrection } from "@/lib/pnr/corrections";
import { formatItineraryText, itineraryFileName } from "@/lib/format/itineraryText";
import { copyText, downloadText } from "@/lib/browser/files";
import { ItineraryView } from "./ItineraryView";

interface Props {
  itinerary: Itinerary;
  options: DisplayOptions;
  setOptions: (p: Partial<DisplayOptions>) => void;
  agency: AgencyProfile;
  corrections: Corrections;
  onCorrect: (key: string, c: SegmentCorrection | null) => void;
}

export function ItineraryOutput({ itinerary, options, setOptions, agency, corrections, onCorrect }: Props) {
  const [copied, setCopied] = useState<"ok" | "fail" | null>(null);
  const text = useMemo(() => formatItineraryText(itinerary, options, agency), [itinerary, options, agency]);
  const seg =
    "inline-flex h-9 items-center gap-1.5 px-3 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-brand/25";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="layout-select" className="mb-1 block text-xs font-medium text-slate-700">
            Layout
          </label>
          <select
            id="layout-select"
            value={options.layout}
            onChange={(e) => setOptions({ layout: e.target.value as LayoutId })}
            className="h-9 rounded-lg border border-input bg-white px-3 text-sm outline-none focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-brand/25"
          >
            {LAYOUTS.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
        </div>
        <div role="group" aria-label="View" className="inline-flex overflow-hidden rounded-lg border bg-white">
          <button
            type="button"
            aria-pressed={options.view === "formatted"}
            onClick={() => setOptions({ view: "formatted" })}
            className={`${seg} ${options.view === "formatted" ? "bg-navy text-white" : "text-slate-700 hover:bg-surface"}`}
          >
            <LayoutList className="size-4" aria-hidden /> Formatted
          </button>
          <button
            type="button"
            aria-pressed={options.view === "text"}
            onClick={() => setOptions({ view: "text" })}
            className={`${seg} border-l ${options.view === "text" ? "bg-navy text-white" : "text-slate-700 hover:bg-surface"}`}
          >
            <FileText className="size-4" aria-hidden /> Text
          </button>
        </div>
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          <Button
            className="h-9 bg-brand px-3 text-white hover:bg-brand/90"
            onClick={async () => {
              const ok = await copyText(text);
              setCopied(ok ? "ok" : "fail");
              setTimeout(() => setCopied(null), 2000);
            }}
          >
            {copied === "ok" ? <Check aria-hidden /> : <Copy aria-hidden />}
            {copied === "ok" ? "Copied" : copied === "fail" ? "Copy failed" : "Copy itinerary"}
          </Button>
          <Button
            variant="outline"
            className="h-9 px-3"
            onClick={() => downloadText(itineraryFileName(itinerary, "txt"), text)}
          >
            <Download aria-hidden /> Download .txt
          </Button>
        </div>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {copied === "ok"
          ? "Itinerary copied to the clipboard."
          : copied === "fail"
            ? "Could not copy. Select the text view and copy manually."
            : ""}
      </p>

      {options.view === "text" ? (
        <pre
          aria-label="Itinerary as plain text"
          tabIndex={0}
          className="overflow-x-auto rounded-xl border bg-white p-4 font-mono text-[13px] leading-6 whitespace-pre-wrap text-slate-900 shadow-sm outline-none focus-visible:ring-3 focus-visible:ring-brand/25"
        >
          {text}
        </pre>
      ) : (
        <ItineraryView
          itinerary={itinerary}
          options={options}
          agency={agency}
          corrections={corrections}
          onCorrect={onCorrect}
        />
      )}
    </div>
  );
}
