import { ArrowRight, Clock } from "lucide-react";

export const RAW = ["1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100", "2  EK 003 K 12OCT 1 DXBLHR HK1  1520 1935"];

// Times are local; durations use each airport's offset (LHE +5, DXB +4, LHR +1 in October).
export const FLIGHTS = [
  { title: "Emirates EK 621 · 12 Oct", route: "Lahore (LHE) 9:00 AM → Dubai (DXB) 11:00 AM · 3h 00m" },
  { title: "Emirates EK 003 · 12 Oct", route: "Dubai (DXB) 3:20 PM → London (LHR) 7:35 PM · 7h 15m" },
];

export const CONNECTION = "Connection in Dubai: 4h 20m";

/** "See the difference": a raw PNR next to the client-ready itinerary it becomes. */
export function BeforeAfter() {
  return (
    <section aria-labelledby="difference-title" className="mx-auto max-w-site px-4 sm:px-6 print:hidden">
      <p className="text-sm font-semibold text-brand">See the difference</p>
      <h2 id="difference-title" className="mt-1 text-2xl font-bold tracking-tight text-navy sm:text-3xl">
        From cryptic GDS codes to a readable itinerary
      </h2>
      <p className="mt-2 text-slate-600">Your client never has to decode a PNR again.</p>

      <div className="mt-6 grid items-center gap-4 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-6">
        <div className="h-full rounded-2xl bg-navy p-5 shadow-sm sm:p-6">
          <p className="text-xs font-semibold tracking-wide text-blue-200 uppercase">Before · raw PNR</p>
          <pre className="mt-4 font-mono text-[11px] leading-7 sm:text-sm sm:leading-8 whitespace-pre-wrap text-blue-300 [overflow-wrap:anywhere]">
            {RAW.join("\n")}
          </pre>
        </div>

        <span
          aria-hidden
          className="mx-auto inline-flex size-12 items-center justify-center rounded-full bg-brand text-white shadow-md"
        >
          <ArrowRight className="size-5 rotate-90 lg:rotate-0" />
        </span>

        <div className="h-full rounded-2xl border bg-white p-6 shadow-sm">
          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">After · client-ready</p>
          <div className="mt-4 space-y-3">
            <div>
              <p className="font-semibold text-navy">{FLIGHTS[0].title}</p>
              <p className="text-slate-600">{FLIGHTS[0].route}</p>
            </div>
            <p className="flex items-center gap-1.5 text-sm text-brand">
              <Clock className="size-4" aria-hidden /> {CONNECTION}
            </p>
            <div>
              <p className="font-semibold text-navy">{FLIGHTS[1].title}</p>
              <p className="text-slate-600">{FLIGHTS[1].route}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
