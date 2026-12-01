const FAQ = [
  {
    q: "Is my PNR sent to a server?",
    a: "No. The converter runs in your browser tab. The PNR text is not uploaded, logged or saved. Only your agency branding and display choices are remembered, and only on your device.",
  },
  {
    q: "Which GDS formats does it read?",
    a: "Amadeus and Sabre itinerary displays have basic support. Galileo/Travelport and Worldspan are experimental. If a layout has no GDS-specific markers, the flights are still read but the GDS is shown as not identified rather than guessed.",
  },
  {
    q: "Is this connected to the airline or GDS?",
    a: "No. It only reads the text you paste. It cannot check seat availability, ticket status or schedule changes. Always confirm details with the airline or the issuing agency.",
  },
  {
    q: "Why is a year shown when my PNR has none?",
    a: "GDS screens print dates without a year. The tool uses the next date that has not passed yet, and later flights never go back in time.",
  },
  {
    q: "Why is an arrival date marked as assumed?",
    a: "When a flight line does not print the arrival day (such as +1), the tool assumes the same day and moves it forward only if the flight would otherwise land before it took off. Use Edit on the flight to confirm or correct it.",
  },
  {
    q: "How are flight durations worked out?",
    a: "Each local time is converted to an exact moment using the airport's time zone, including daylight-saving changes, and the duration is the difference between the two moments.",
  },
];

export function Faq() {
  return (
    <section aria-labelledby="faq-title" className="mx-auto max-w-7xl px-4 sm:px-6 print:hidden">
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
