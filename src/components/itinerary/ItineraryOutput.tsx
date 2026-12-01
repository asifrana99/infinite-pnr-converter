"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Download, FileText, LayoutList, Loader2, MessageCircle, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Itinerary } from "@/types/itinerary";
import { LAYOUTS, type DisplayOptions, type LayoutId } from "@/lib/display/options";
import type { AgencyProfile } from "@/lib/agency/profile";
import type { Corrections, SegmentCorrection } from "@/lib/pnr/corrections";
import { formatItineraryText, itineraryFileName } from "@/lib/format/itineraryText";
import { normalizeWhatsAppNumber, whatsappMessage, whatsappUrl } from "@/lib/format/whatsapp";
import { copyText, downloadBlob, downloadText } from "@/lib/browser/files";
import { ItineraryView } from "./ItineraryView";

interface Props {
  itinerary: Itinerary;
  options: DisplayOptions;
  setOptions: (p: Partial<DisplayOptions>) => void;
  agency: AgencyProfile;
  corrections: Corrections;
  onCorrect: (key: string, c: SegmentCorrection | null) => void;
}

type Flash = { key: "copy" | "wa" | "pdf"; ok: boolean; msg: string } | null;

export function ItineraryOutput({ itinerary, options, setOptions, agency, corrections, onCorrect }: Props) {
  const [flash, setFlash] = useState<Flash>(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [clientNumber, setClientNumber] = useState("");
  const text = useMemo(() => formatItineraryText(itinerary, options, agency), [itinerary, options, agency]);
  const waText = useMemo(() => whatsappMessage(itinerary, options, agency), [itinerary, options, agency]);
  const waNumber = normalizeWhatsAppNumber(clientNumber);
  const numberInvalid = clientNumber.trim() !== "" && !waNumber;

  const show = (f: NonNullable<Flash>) => {
    setFlash(f);
    setTimeout(() => setFlash((cur) => (cur === f ? null : cur)), 2500);
  };
  const downloadPdf = async () => {
    setPdfBusy(true);
    try {
      const { buildItineraryPdf } = await import("@/lib/pdf/download");
      downloadBlob(itineraryFileName(itinerary, "pdf"), await buildItineraryPdf(itinerary, options, agency));
      show({ key: "pdf", ok: true, msg: "PDF downloaded." });
    } catch {
      show({ key: "pdf", ok: false, msg: "Could not create the PDF. Check your connection and try again." });
    } finally {
      setPdfBusy(false);
    }
  };

  const seg =
    "inline-flex h-9 items-center gap-1.5 px-3 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-brand/25";
  const btn = "h-10 px-3";

  return (
    <div className="space-y-4">
      <section aria-labelledby="share-title" className="rounded-xl border bg-white p-4 shadow-sm print:hidden">
        <h3 id="share-title" className="mb-3 text-sm font-semibold text-navy">
          Send to your client
        </h3>
        <div className="flex flex-wrap gap-2">
          <Button
            className={`${btn} bg-brand text-white hover:bg-brand/90`}
            onClick={async () => {
              const ok = await copyText(text);
              show({
                key: "copy",
                ok,
                msg: ok ? "Itinerary copied." : "Could not copy. Use the Text view and copy manually.",
              });
            }}
          >
            {flash?.key === "copy" && flash.ok ? <Check aria-hidden /> : <Copy aria-hidden />}
            {flash?.key === "copy" && flash.ok ? "Copied" : "Copy itinerary"}
          </Button>
          <Button variant="outline" className={btn} onClick={downloadPdf} disabled={pdfBusy}>
            {pdfBusy ? <Loader2 className="animate-spin" aria-hidden /> : <Download aria-hidden />}
            {pdfBusy ? "Preparing PDF…" : "Download PDF"}
          </Button>
          <Button
            variant="outline"
            className={btn}
            onClick={() => downloadText(itineraryFileName(itinerary, "txt"), text)}
          >
            <FileText aria-hidden /> Download .txt
          </Button>
          <Button variant="outline" className={btn} onClick={() => window.print()}>
            <Printer aria-hidden /> Print
          </Button>
        </div>

        <div className="mt-4 border-t pt-4">
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-48 flex-1">
              <label htmlFor="wa-number" className="mb-1 block text-xs font-medium text-slate-700">
                Client WhatsApp number (optional)
              </label>
              <input
                id="wa-number"
                value={clientNumber}
                onChange={(e) => setClientNumber(e.target.value)}
                inputMode="tel"
                autoComplete="off"
                placeholder="e.g. 0300 1234567 or +971 50 123 4567"
                aria-invalid={numberInvalid}
                aria-describedby="wa-number-hint"
                className="h-10 w-full rounded-lg border border-input bg-white px-3 text-sm outline-none focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-brand/25 aria-invalid:border-red-500"
              />
            </div>
            <a
              href={whatsappUrl(waText, waNumber)}
              target="_blank"
              rel="noopener noreferrer"
              aria-disabled={numberInvalid}
              onClick={(e) => numberInvalid && e.preventDefault()}
              className={`inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-white outline-none focus-visible:ring-3 focus-visible:ring-emerald-300 ${
                numberInvalid ? "cursor-not-allowed bg-emerald-700/50" : "bg-emerald-700 hover:bg-emerald-800"
              }`}
            >
              <MessageCircle className="size-4" aria-hidden /> Share via WhatsApp
            </a>
            <Button
              variant="outline"
              className={btn}
              onClick={async () => {
                const ok = await copyText(waText);
                show({ key: "wa", ok, msg: ok ? "WhatsApp message copied." : "Could not copy the message." });
              }}
            >
              {flash?.key === "wa" && flash.ok ? <Check aria-hidden /> : <Copy aria-hidden />}
              {flash?.key === "wa" && flash.ok ? "Copied" : "Copy WhatsApp message"}
            </Button>
          </div>
          <p id="wa-number-hint" className={`mt-1.5 text-xs ${numberInvalid ? "text-red-700" : "text-slate-500"}`}>
            {numberInvalid
              ? "Enter the number with country code, or a Pakistani mobile number starting 03."
              : "WhatsApp opens with the message ready to send. A link cannot attach files: to send the PDF, download it and attach it in WhatsApp. The number is not saved."}
          </p>
        </div>
        <p
          role="status"
          aria-live="polite"
          className={`mt-2 text-xs ${flash && !flash.ok ? "text-red-700" : "text-emerald-700"}`}
        >
          {flash?.msg ?? ""}
        </p>
      </section>

      <div className="flex flex-wrap items-end gap-3 print:hidden">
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
      </div>

      {options.view === "text" ? (
        <pre
          aria-label="Itinerary as plain text"
          tabIndex={0}
          className="overflow-x-auto rounded-xl border bg-white p-4 font-mono text-[13px] leading-6 whitespace-pre-wrap text-slate-900 shadow-sm outline-none focus-visible:ring-3 focus-visible:ring-brand/25 print:border-0 print:p-0 print:shadow-none"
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
