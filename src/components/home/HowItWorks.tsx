const STEPS = [
  {
    title: "Copy from your GDS",
    text: "Select the itinerary on your Amadeus, Sabre, Galileo or Worldspan screen: passenger names and the numbered flight lines.",
  },
  {
    title: "Paste and check",
    text: "The layout is recognised as you paste. Anything the tool had to assume, such as an arrival date, is marked so you can check and correct it.",
  },
  {
    title: "Send it to your client",
    text: "Pick a layout, add your agency details and a note, then copy the itinerary or download it as a text file.",
  },
];

export function HowItWorks() {
  return (
    <section aria-labelledby="how-title" className="mx-auto max-w-site px-4 sm:px-6 print:hidden">
      <h2 id="how-title" className="text-2xl font-semibold text-navy">
        How it works
      </h2>
      <ol className="mt-5 grid gap-4 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s.title} className="rounded-xl border bg-white p-5 shadow-sm">
            <span className="inline-flex size-8 items-center justify-center rounded-full bg-brand-50 text-sm font-semibold text-brand">
              {i + 1}
            </span>
            <h3 className="mt-3 font-semibold text-navy">{s.title}</h3>
            <p className="mt-1 text-sm text-slate-700">{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
