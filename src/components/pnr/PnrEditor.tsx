"use client";

import { forwardRef, useState } from "react";
import { Check, ClipboardPaste, Copy, Eraser, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SAMPLE_PNRS } from "@/lib/pnr/samples";
import { MAX_INPUT_CHARS } from "@/lib/pnr/limits";
import { copyText } from "@/lib/browser/files";
import type { GdsDetectionResult, GdsId } from "@/types/pnr";
import { GdsBadge } from "./GdsBadge";
import { GDS_IDS, GDS_LABELS, GDS_SUPPORT } from "./gds";

interface Props {
  value: string;
  onChange: (v: string) => void;
  onConvert: () => void;
  onClear: () => void;
  onSample: (id: GdsId) => void;
  gds: GdsId | "auto";
  onGdsChange: (g: GdsId | "auto") => void;
  detected?: GdsDetectionResult;
  /** At least one flight was converted (changes the "not identified" badge wording). */
  hasFlights?: boolean;
  status: string;
}

export const PnrEditor = forwardRef<HTMLTextAreaElement, Props>(function PnrEditor(
  { value, onChange, onConvert, onClear, onSample, gds, onGdsChange, detected, hasFlights, status },
  ref,
) {
  const [copied, setCopied] = useState(false);
  const over = value.length > MAX_INPUT_CHARS;
  return (
    <section aria-labelledby="pnr-input-title" className="rounded-xl border bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="pnr-input-title" className="text-base font-semibold text-navy">
          1. Paste the PNR
        </h2>
        <GdsBadge gds={detected} hasFlights={hasFlights} />
      </div>

      <label htmlFor="pnr-input" className="sr-only">
        PNR text
      </label>
      <textarea
        id="pnr-input"
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            onConvert();
          }
        }}
        spellCheck={false}
        autoCapitalize="characters"
        autoComplete="off"
        rows={12}
        wrap="soft"
        placeholder={"Paste the itinerary from your GDS screen, e.g.\n1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100"}
        aria-describedby="pnr-help pnr-count pnr-status"
        className="block min-h-[19.5rem] w-full resize-y overflow-x-hidden whitespace-pre-wrap [overflow-wrap:anywhere] rounded-lg border border-input bg-surface px-3 py-2.5 font-mono text-[13px] leading-6 text-slate-900 outline-none placeholder:text-slate-400 focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-brand/25"
      />
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <p id="pnr-help">
          Converts as you type. <kbd className="rounded border bg-surface px-1 font-mono">Ctrl</kbd>+
          <kbd className="rounded border bg-surface px-1 font-mono">Enter</kbd> converts now.
        </p>
        <p id="pnr-count" className={over ? "font-medium text-red-700" : undefined}>
          {value.length.toLocaleString("en")} / {MAX_INPUT_CHARS.toLocaleString("en")} characters
        </p>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <Button onClick={onConvert} className="h-10 bg-brand px-4 text-white hover:bg-brand/90">
          <Zap aria-hidden /> Convert
        </Button>
        <Button variant="outline" className="h-10 px-3" onClick={onClear} disabled={!value}>
          <Eraser aria-hidden /> Clear
        </Button>
        <Button
          variant="outline"
          className="h-10 px-3"
          disabled={!value}
          onClick={async () => {
            if (await copyText(value)) {
              setCopied(true);
              setTimeout(() => setCopied(false), 1800);
            }
          }}
        >
          {copied ? <Check aria-hidden /> : <Copy aria-hidden />} {copied ? "Copied" : "Copy input"}
        </Button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-[auto_1fr] sm:items-center">
        <label htmlFor="gds-select" className="text-sm font-medium text-slate-700">
          GDS
        </label>
        <select
          id="gds-select"
          value={gds}
          onChange={(e) => onGdsChange(e.target.value as GdsId | "auto")}
          className="h-10 rounded-lg border border-input bg-white px-3 text-sm outline-none focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-brand/25"
        >
          <option value="auto">Auto-detect (recommended)</option>
          {GDS_IDS.map((id) => (
            <option key={id} value={id}>
              {GDS_LABELS[id]} ({GDS_SUPPORT[id]})
            </option>
          ))}
        </select>
      </div>

      <div className="mt-4">
        <p className="mb-2 flex items-center gap-1.5 text-sm font-medium text-slate-700">
          <ClipboardPaste className="size-4" aria-hidden /> Try a sample PNR
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {GDS_IDS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => onSample(id)}
              title={SAMPLE_PNRS[id].description}
              className="rounded-lg border bg-white px-3 py-2 text-left text-sm transition-colors outline-none hover:border-brand/40 hover:bg-brand-50 focus-visible:ring-3 focus-visible:ring-brand/25"
            >
              <span className="block font-medium text-navy">{SAMPLE_PNRS[id].label}</span>
              <span className="block truncate text-xs text-slate-600">{SAMPLE_PNRS[id].description}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">Samples are invented bookings for demonstration.</p>
      </div>

      <p
        id="pnr-status"
        role="status"
        aria-live="polite"
        className="mt-4 rounded-lg bg-surface px-3 py-2 text-sm text-slate-700"
      >
        {status}
      </p>
    </section>
  );
});
