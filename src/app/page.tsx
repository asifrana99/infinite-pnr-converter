import { Lock, ShieldCheck, Zap } from "lucide-react";
import { PnrConverter } from "@/components/pnr/PnrConverter";
import { HowItWorks } from "@/components/home/HowItWorks";
import { ReferenceTables } from "@/components/home/ReferenceTables";
import { Faq } from "@/components/home/Faq";
import { DirectoryTeasers } from "@/components/home/DirectoryTeasers";

const CHIPS = [
  { icon: Lock, text: "Runs in your browser" },
  { icon: ShieldCheck, text: "No sign-up" },
  { icon: Zap, text: "Free" },
];

export default function Home() {
  return (
    <>
      <div className="bg-navy print:hidden">
        <div className="mx-auto max-w-7xl px-4 pt-8 pb-20 sm:px-6 sm:pt-10">
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            PNR converter for travel agents
          </h1>
          <p className="mt-2 max-w-2xl text-blue-100">
            Paste a booking from Amadeus, Sabre, Galileo or Worldspan and get a clean itinerary with local times, flight
            durations and connections, ready to send to your client.
          </p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {CHIPS.map(({ icon: Icon, text }) => (
              <li
                key={text}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-sm text-white"
              >
                <Icon className="size-3.5" aria-hidden /> {text}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <main id="main" className="flex-1 space-y-16 print:space-y-0">
        <div className="mx-auto -mt-14 max-w-7xl px-4 sm:px-6 print:mt-0 print:max-w-none print:px-0">
          <PnrConverter />
        </div>
        <HowItWorks />
        <ReferenceTables />
        <DirectoryTeasers />
        <Faq />
      </main>
    </>
  );
}
