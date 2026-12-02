import { FAQ } from "@/lib/content/faq";

export function Faq() {
  return (
    <section aria-labelledby="faq-title" className="mx-auto max-w-site px-4 sm:px-6 print:hidden">
      <h2 id="faq-title" className="text-2xl font-semibold text-navy">
        Questions agents ask
      </h2>
      <div className="mt-5 divide-y rounded-xl border bg-white shadow-sm">
        {FAQ.map((f) => (
          <details key={f.q} className="group px-5 py-4">
            <summary className="cursor-pointer list-none font-medium text-navy outline-none focus-visible:ring-3 focus-visible:ring-brand/25 [&::-webkit-details-marker]:hidden">
              <span className="mr-2 inline-block text-brand transition-transform group-open:rotate-90" aria-hidden>
                ›
              </span>
              {f.q}
            </summary>
            <p className="mt-2 pl-5 text-sm text-slate-700">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
