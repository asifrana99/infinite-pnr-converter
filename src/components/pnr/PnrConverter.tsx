"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Plane } from "lucide-react";
import type { GdsId } from "@/types/pnr";
import type { Corrections, SegmentCorrection } from "@/lib/pnr/corrections";
import { SAMPLE_PNRS } from "@/lib/pnr/samples";
import { useAgencyProfile, useDisplayOptions, useHydrated } from "@/hooks/useSettings";
import { ItineraryOutput } from "@/components/itinerary/ItineraryOutput";
import { PnrEditor } from "./PnrEditor";
import { IssuesPanel } from "./IssuesPanel";
import { DisplayOptionsPanel } from "./DisplayOptionsPanel";
import { AgencyBar } from "./AgencyBar";
import { GDS_LABELS } from "./gds";

type Engine = typeof import("@/lib/pnr/engine");
const DEBOUNCE_MS = 250;

/**
 * The converter workspace. Parsing runs in this browser tab: the engine and airport data are
 * loaded with a dynamic import, and the PNR text is never sent anywhere or stored.
 */
export function PnrConverter() {
  const [input, setInput] = useState("");
  const [debounced, setDebounced] = useState("");
  const [gds, setGds] = useState<GdsId | "auto">("auto");
  const [corrections, setCorrections] = useState<Corrections>({});
  const [engine, setEngine] = useState<Engine | null>(null);
  const [engineFailed, setEngineFailed] = useState(false);
  const [options, setOptions] = useDisplayOptions();
  const agency = useAgencyProfile();
  const hydrated = useHydrated();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const outputRef = useRef<HTMLElement>(null);

  // Parser + ~170 KB airport data load on first intent (focus, touch or hover on the editor), not on
  // page load: this keeps the page responsive on phones until the agent actually starts.
  const engineRequested = useRef(false);
  const loadEngine = useCallback(() => {
    if (engineRequested.current) return;
    engineRequested.current = true;
    import("@/lib/pnr/engine").then(setEngine, () => setEngineFailed(true));
  }, []);

  useEffect(() => {
    if (input === debounced) return;
    const t = setTimeout(() => setDebounced(input), DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [input, debounced]);

  const result = useMemo(
    () =>
      engine && debounced.trim()
        ? engine.convert(debounced, { gds: gds === "auto" ? undefined : gds, corrections })
        : null,
    [engine, debounced, gds, corrections],
  );

  const showOutput = () => {
    if (window.matchMedia("(max-width: 1023px)").matches)
      outputRef.current?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "start",
      });
  };
  const convertNow = () => {
    setDebounced(input);
    showOutput();
  };
  const loadText = (text: string) => {
    setInput(text);
    setDebounced(text);
    setCorrections({});
  };
  const onCorrect = useCallback((key: string, c: SegmentCorrection | null) => {
    setCorrections((prev) => {
      const next = { ...prev };
      if (c) next[key] = { ...prev[key], ...c };
      else delete next[key];
      return next;
    });
  }, []);

  const jumpToLine = (line: number) => {
    const ta = textareaRef.current;
    if (!ta) return;
    const lines = ta.value.split(/\r\n|\r|\n/);
    const start = lines.slice(0, line - 1).reduce((n, l) => n + l.length + 1, 0);
    ta.focus();
    ta.setSelectionRange(start, start + (lines[line - 1]?.length ?? 0));
    const lh = parseFloat(getComputedStyle(ta).lineHeight) || 24;
    ta.scrollTop = Math.max(0, (line - 3) * lh);
  };

  const it = result?.itinerary;
  const status = !input.trim()
    ? "Waiting for a PNR."
    : engineFailed
      ? "Could not load the converter. Check your connection and reload the page."
      : !engine || input !== debounced
        ? "Reading…"
        : it
          ? [
              `${it.segments.length} flight${it.segments.length === 1 ? "" : "s"}`,
              it.gds.detected === "unknown"
                ? "format not identified (converted anyway)"
                : it.gds.detected === "mixed"
                  ? "mixed layouts"
                  : `${GDS_LABELS[it.gds.detected]} (${it.gds.confidence})`,
              it.errors.length && `${it.errors.length} error${it.errors.length === 1 ? "" : "s"}`,
              it.warnings.length && `${it.warnings.length} warning${it.warnings.length === 1 ? "" : "s"}`,
            ]
              .filter(Boolean)
              .join(" · ")
          : "";

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,42fr)_minmax(0,58fr)] xl:items-start print:block">
      <div
        className="space-y-5 xl:sticky xl:top-24 print:hidden"
        onFocus={loadEngine}
        onPointerDown={loadEngine}
        onPointerEnter={loadEngine}
      >
        <PnrEditor
          ref={textareaRef}
          value={input}
          onChange={(v) => {
            loadEngine();
            setInput(v);
          }}
          onConvert={convertNow}
          onClear={() => {
            loadText("");
            textareaRef.current?.focus();
          }}
          onSample={(id) => {
            loadEngine();
            setGds("auto");
            loadText(SAMPLE_PNRS[id].text);
            showOutput();
          }}
          gds={gds}
          onGdsChange={setGds}
          detected={it?.gds}
          hasFlights={!!it?.segments.length}
          status={status}
        />
        {it && <IssuesPanel errors={it.errors} warnings={it.warnings} notes={it.notes} onJump={jumpToLine} />}
      </div>

      <section ref={outputRef} aria-labelledby="output-title" className="scroll-mt-4 space-y-4">
        <h2 id="output-title" className="text-base font-semibold text-navy xl:text-white print:hidden">
          2. Your itinerary
        </h2>
        <div className="space-y-4 print:hidden">
          <AgencyBar key={hydrated ? "client" : "server"} initial={agency} />
          <DisplayOptionsPanel options={options} onChange={setOptions} />
        </div>
        {it && it.segments.length > 0 ? (
          <ItineraryOutput
            itinerary={it}
            options={options}
            setOptions={setOptions}
            agency={agency}
            corrections={corrections}
            onCorrect={onCorrect}
          />
        ) : (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed bg-white px-6 py-12 text-center print:hidden">
            <Plane className="size-8 text-brand" aria-hidden />
            <p className="font-medium text-navy">
              {it ? "No flights to show yet" : "Your converted itinerary will appear here"}
            </p>
            <p className="max-w-sm text-sm text-slate-600">
              {it
                ? "Check the messages next to the input. Make sure the numbered flight lines are included."
                : "Paste a PNR or try one of the samples. Nothing you paste leaves this browser."}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
