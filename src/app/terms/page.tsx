import type { Metadata } from "next";
import Link from "next/link";
import { StaticPage } from "@/components/content/StaticPage";
import { CONTACT, LEGAL_UPDATED } from "@/lib/content/contact";

export const metadata: Metadata = {
  title: "Terms of use – Infinite Journey PNR Converter",
  description: "The terms for using the free Infinite Journey PNR Converter and its airline and airport directories.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <StaticPage title="Terms of use" path="/terms" updated={LEGAL_UPDATED}>
      <p>
        These terms apply to the PNR Converter and the airline and airport directories on this website, provided by{" "}
        {CONTACT.company}. By using them you accept these terms.
      </p>

      <h2>A free tool, provided as it is</h2>
      <p>
        The converter is free to use. It reformats text you paste; it is not connected to any reservation system or
        airline, and it does not issue, change or confirm bookings. We work to keep it accurate, but we cannot guarantee
        that every PNR is read correctly, that every airline or airport detail is current, or that the service is always
        available.
      </p>

      <h2>Check before you send</h2>
      <p>
        You are responsible for checking every itinerary before you give it to a traveller, especially dates, times,
        airports and anything the converter marks as assumed. Flight details must always be verified with the airline or
        the issuing agency before travel.
      </p>

      <h2>Your content</h2>
      <p>
        You keep all rights to the booking information you paste. It is processed in your browser and is not sent to us
        (see the <Link href="/privacy-policy">privacy policy</Link>). Use the tool only with booking information you are
        allowed to handle, and respect your travellers&apos; privacy when sharing itineraries.
      </p>

      <h2>Fair use</h2>
      <ul>
        <li>Do not try to disrupt the website, overload it with automated requests, or bypass its protections.</li>
        <li>Do not present the tool or its output as an airline or GDS service.</li>
        <li>Agency branding you add must be your own or used with permission.</li>
      </ul>

      <h2>Data and licences</h2>
      <p>
        Airport data comes from OurAirports (public domain). Airline data comes from OpenFlights under the Open Database
        License (ODbL 1.0); the airline list on this site is a derivative database made available under the same
        licence. Time zones come from mwgg/Airports (MIT) and the IANA time zone database. Country flags are from
        flag-icons (MIT), and the PDF font is Inter (SIL Open Font License).
      </p>

      <h2>Liability</h2>
      <p>
        To the extent the law allows, {CONTACT.company} is not liable for losses caused by errors in converted
        itineraries or directory data, or by relying on them without checking with the airline.
      </p>

      <h2>Changes</h2>
      <p>
        We may update the tool and these terms. The date at the top shows the latest version. Questions:{" "}
        <Link href="/contact">contact us</Link>.
      </p>
    </StaticPage>
  );
}
