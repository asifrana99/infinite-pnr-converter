import type { Metadata } from "next";
import Link from "next/link";
import { StaticPage } from "@/components/content/StaticPage";
import { CONTACT } from "@/lib/content/contact";
import meta from "@/data/meta.json";

export const metadata: Metadata = {
  title: "About the PNR Converter – Infinite Journey",
  description:
    "A free tool from Infinite Journey that turns GDS booking text into a clear itinerary for travellers. How it works, where the data comes from and what it cannot do.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <StaticPage
      title="About the PNR Converter"
      path="/about"
      intro="A free tool for travel agents, made by Infinite Journey, a travel agency in Pakistan."
    >
      <h2>What it does</h2>
      <p>
        Travel agents work in reservation systems such as Amadeus, Sabre, Galileo and Worldspan, whose screens are
        written in a compact code that travellers cannot read. This converter turns that text into an itinerary a client
        understands: airline names, cities, local departure and arrival times, flight durations and connection times. It
        can be copied, shared on WhatsApp, printed or saved as a branded PDF.
      </p>
      <h2>How it works</h2>
      <ul>
        <li>
          <strong>Your PNR stays in your browser.</strong> The text you paste is read by code running on your own
          device. It is not uploaded, logged or stored.
        </li>
        <li>
          <strong>It reads text only.</strong> There is no connection to any GDS or airline. The tool cannot check
          availability, ticket status or schedule changes.
        </li>
        <li>
          <strong>It does not guess silently.</strong> Where something has to be assumed, such as an arrival date the
          PNR does not print, the itinerary says so and lets you correct it.
        </li>
        <li>
          <strong>Durations use real time zones.</strong> Local times are converted using each airport&apos;s time zone,
          including daylight-saving changes.
        </li>
      </ul>
      <h2>Where the data comes from</h2>
      <p>
        {meta.counts.airports.toLocaleString("en")} airports come from OurAirports (public domain) with time zones from
        mwgg/Airports and the IANA time zone database. {meta.counts.airlines.toLocaleString("en")} airlines come from
        OpenFlights, licensed under the Open Database License, with Pakistani and Gulf carriers checked by hand. Data
        last updated {meta.generatedAt}. Browse them in the <Link href="/airlines">airline</Link> and{" "}
        <Link href="/airports">airport</Link> directories.
      </p>
      <h2>Limitations</h2>
      <ul>
        <li>Amadeus and Sabre itinerary displays have basic support; Galileo and Worldspan are experimental.</li>
        <li>Airline confirmation emails and baggage screenshots are not read yet.</li>
        <li>Some airlines listed in the open data may no longer operate.</li>
        <li>Cabin names are the usual meaning of a booking class; each airline sets its own.</li>
      </ul>
      <p>
        <strong>Always verify flight details with the airline or the issuing agency before travel.</strong>
      </p>
      <h2>Who runs it</h2>
      <p>
        The converter is provided free by {CONTACT.company}. For flight bookings and travel help, visit{" "}
        <a href={CONTACT.website}>{CONTACT.websiteDisplay}</a> or call {CONTACT.phoneDisplay}. Questions about the tool:{" "}
        <Link href="/contact">contact us</Link>.
      </p>
    </StaticPage>
  );
}
