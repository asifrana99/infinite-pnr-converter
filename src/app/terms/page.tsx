import type { Metadata } from "next";
import Link from "next/link";
import { StaticPage } from "@/components/content/StaticPage";
import { CONTACT, LEGAL_UPDATED } from "@/lib/content/contact";

export const metadata: Metadata = {
  title: "Terms of use – Infinite Journey PNR Converter",
  description:
    "The terms for using the free Infinite Journey PNR Converter, its airline and airport directories, and its hotel finder.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <StaticPage title="Terms of use" path="/terms" updated={LEGAL_UPDATED}>
      <p>
        These terms apply to the PNR Converter, the airline and airport directories and the hotel finder on this
        website, provided by {CONTACT.company}. By using them you accept these terms.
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

      <h2 id="hotels">Hotel information and photos</h2>
      <p>
        Hotel details are for guidance only. Each published distance is shown with its source and the date we read it,
        and sources measure in different ways. Distances marked as calculated and times marked &quot;est.&quot; are our
        own estimates. Hotels can change their details, shuttles or names, so confirm them with the hotel or your
        supplier before booking. We do not show prices or availability, and being listed here does not mean a hotel
        endorses this website.
      </p>
      <p>
        Photos belong to the authors named in their credits and are used under the free licence shown with each photo;
        they are cropped to fit. Pictures of Makkah and Madinah in general are not photos of a hotel. Do not reuse a
        photo unless its licence allows it, and keep the credit when you share it. If you own a photo or represent a
        hotel and want something corrected or removed, <Link href="/contact">contact us</Link>.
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
        flag-icons (MIT), hotel reference points are © OpenStreetMap contributors (ODbL), and the PDF font is Inter (SIL
        Open Font License).
      </p>

      <h2>Liability</h2>
      <p>
        To the extent the law allows, {CONTACT.company} is not liable for losses caused by errors in converted
        itineraries, directory data or hotel information, or by relying on them without checking with the airline or
        hotel.
      </p>

      <h2>Changes</h2>
      <p>
        We may update the tool and these terms. The date at the top shows the latest version. Questions:{" "}
        <Link href="/contact">contact us</Link>.
      </p>
    </StaticPage>
  );
}
