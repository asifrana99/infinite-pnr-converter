import Link from "next/link";
import { Building2, Plane } from "lucide-react";
import meta from "@/data/meta.json";

export function DirectoryTeasers() {
  const cards = [
    {
      href: "/airlines",
      icon: Plane,
      title: "Airline codes",
      text: `Look up ${meta.counts.airlines.toLocaleString("en")} airlines by name, IATA or ICAO code, callsign or country.`,
    },
    {
      href: "/airports",
      icon: Building2,
      title: "Airport codes",
      text: `Find ${meta.counts.airports.toLocaleString("en")} airports by city or code, with ICAO codes and time zones.`,
    },
  ];
  return (
    <section aria-labelledby="dir-title" className="mx-auto max-w-site px-4 sm:px-6 print:hidden">
      <h2 id="dir-title" className="text-2xl font-semibold text-navy">
        Code lookup
      </h2>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {cards.map(({ href, icon: Icon, title, text }) => (
          <Link
            key={href}
            href={href}
            className="flex gap-4 rounded-xl border bg-white p-5 shadow-sm outline-none hover:border-brand/40 focus-visible:ring-3 focus-visible:ring-brand/25"
          >
            <Icon className="size-6 shrink-0 text-brand" aria-hidden />
            <span>
              <span className="block font-semibold text-navy">{title}</span>
              <span className="mt-1 block text-sm text-slate-700">{text}</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
