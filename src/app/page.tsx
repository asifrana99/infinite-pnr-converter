import { Lock, ShieldCheck, Zap } from "lucide-react";
import { PnrConverter } from "@/components/pnr/PnrConverter";
import { BeforeAfter } from "@/components/home/BeforeAfter";
import { HowItWorks } from "@/components/home/HowItWorks";
import { ReferenceTables } from "@/components/home/ReferenceTables";
import { Faq } from "@/components/home/Faq";
import { DirectoryTeasers } from "@/components/home/DirectoryTeasers";
import { JsonLd } from "@/components/directory/JsonLd";
import { FAQ } from "@/lib/content/faq";
import { CONTACT } from "@/lib/content/contact";
import { SITE_URL } from "@/lib/site";
import meta from "@/data/meta.json";

const WEB_APP_LD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Infinite Journey PNR Converter",
  url: SITE_URL,
  applicationCategory: "TravelApplication",
  operatingSystem: "Any (web browser)",
  description:
    "Free PNR converter for travel agents: Amadeus, Sabre, Galileo and Worldspan itineraries to a clear itinerary with local times, durations, PDF and WhatsApp sharing.",
  offers: { "@type": "Offer", price: "0", priceCurrency: "PKR" },
  provider: { "@type": "TravelAgency", name: CONTACT.company, url: CONTACT.website, telephone: CONTACT.phoneTel },
};
const FAQ_LD = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
};

const CHIPS = [
  { icon: Lock, text: "Runs in your browser" },
  { icon: ShieldCheck, text: "No sign-up" },
  { icon: Zap, text: "Free" },
];

export default function Home() {
  return (
    <>
      <JsonLd data={WEB_APP_LD} />
      <JsonLd data={FAQ_LD} />
      <section aria-label="Introduction" className="hero-bg print:hidden">
        <div className="mx-auto max-w-site px-4 pt-10 pb-24 sm:px-6 sm:pt-14 sm:pb-28">
          <p className="text-sm font-semibold tracking-widest text-blue-200 uppercase">Free tool for travel agents</p>
          <h1 className="mt-2 max-w-3xl text-3xl leading-tight font-semibold tracking-tight text-white sm:text-5xl">
            Turn any PNR into a <span className="text-blue-300">clear itinerary</span>
          </h1>
          <p className="mt-4 max-w-2xl text-base text-blue-100 sm:text-lg">
            Paste a booking from Amadeus, Sabre, Galileo or Worldspan and get local times, flight durations and
            connections, ready to send to your client by WhatsApp, PDF or print.
          </p>
          <ul className="mt-6 flex flex-wrap gap-2">
            {CHIPS.map(({ icon: Icon, text }) => (
              <li
                key={text}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-sm text-white backdrop-blur-sm"
              >
                <Icon className="size-4" aria-hidden /> {text}
              </li>
            ))}
          </ul>
          <dl className="mt-8 grid max-w-xl grid-cols-3 gap-4 text-white">
            {[
              [meta.counts.airports.toLocaleString("en"), "airports"],
              [meta.counts.airlines.toLocaleString("en"), "airlines"],
              ["4", "GDS layouts"],
            ].map(([n, label]) => (
              <div key={label} className="border-l-2 border-blue-400/60 pl-3">
                <dt className="sr-only">{label}</dt>
                <dd className="text-2xl font-semibold tabular-nums sm:text-3xl">{n}</dd>
                <dd className="text-xs text-blue-200 sm:text-sm">{label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <main id="main" className="flex-1 space-y-16 print:space-y-0">
        <div className="mx-auto -mt-16 max-w-site px-4 sm:px-6 print:mt-0 print:max-w-none print:px-0">
          <PnrConverter />
        </div>
        <BeforeAfter />
        <HowItWorks />
        <ReferenceTables />
        <DirectoryTeasers />
        <Faq />
      </main>
    </>
  );
}
