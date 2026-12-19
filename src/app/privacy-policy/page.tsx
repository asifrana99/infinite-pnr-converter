import type { Metadata } from "next";
import Link from "next/link";
import { StaticPage } from "@/components/content/StaticPage";
import { CONTACT, LEGAL_UPDATED } from "@/lib/content/contact";

export const metadata: Metadata = {
  title: "Privacy policy – Infinite Journey PNR Converter",
  description:
    "Your PNR never leaves your browser. What the PNR Converter stores on your device, what the contact form sends, and nothing else.",
  alternates: { canonical: "/privacy-policy" },
};

export default function PrivacyPage() {
  return (
    <StaticPage title="Privacy policy" path="/privacy-policy" updated={LEGAL_UPDATED}>
      <h2>In short</h2>
      <ul>
        <li>The PNR text you paste is processed in your browser and is never sent to us or anyone else.</li>
        <li>We do not use analytics, advertising trackers or cookies.</li>
        <li>Your agency branding and display choices are saved only in your browser, and you can delete them.</li>
        <li>If you use the contact form, we receive what you write so that we can reply.</li>
      </ul>

      <h2>PNR text and itineraries</h2>
      <p>
        The converter reads your PNR with code that runs on your own device. Passenger names, flights, booking
        references and the itineraries, PDFs and messages created from them are not uploaded, logged or stored by this
        website. When you download a PDF or text file, it is created in your browser and saved to your device.
      </p>
      <p>
        When you use <strong>Share via WhatsApp</strong>, the itinerary text is handed to WhatsApp (wa.me) in the link
        you open. From then on WhatsApp&apos;s own privacy policy applies. The optional client number you type there is
        not saved.
      </p>

      <h2>Stored on your device</h2>
      <p>The converter uses your browser&apos;s own storage, not cookies, for these conveniences:</p>
      <ul>
        <li>
          <code>ij.agency.v1</code>: agency name, phone, website, client note and logo, only when &quot;Remember on this
          device&quot; is ticked.
        </li>
        <li>
          <code>ij.displayOptions.v1</code>: your layout and display choices.
        </li>
        <li>
          <code>ij.hotelShortlist.v1</code>: the hotels you add to a shortlist.
        </li>
        <li>
          <code>ij.hotelFinder</code>: your last hotel filters, kept only until you close the tab.
        </li>
      </ul>
      <p>
        These never leave your device. Remove branding and display choices with <strong>Clear saved data</strong> in the
        Agency branding panel, and a shortlist with <strong>Clear shortlist</strong> on the hotels page. Clearing site
        data in your browser removes everything.
      </p>

      <h2>Hotel pages and photos</h2>
      <p>
        Hotel pages contain information about hotels, not about you or your travellers. Hotel photos are stored on this
        website, so viewing them contacts no other site. Shortlist PDFs and images are made in your browser and are not
        uploaded. A photo credit may name the photographer or owner, as the photo&apos;s licence requires. To have a
        credit corrected or a photo removed, <Link href="/contact">contact us</Link>.
      </p>

      <h2>Contact form</h2>
      <p>
        If you send a message, we receive your name, the phone number or email you give for a reply, and your message.
        We use them only to answer you. Messages are passed to us through an email or form service and are not stored by
        this website. Please do not include full PNRs, passport numbers or payment details.
      </p>

      <h2>Hosting</h2>
      <p>
        Like any website, our hosting provider handles technical data such as IP addresses and the pages requested, to
        deliver the site and protect it from abuse. We do not use this data to identify visitors. The PNR text is never
        part of these requests.
      </p>

      <h2>Links to other sites</h2>
      <p>
        Links to WhatsApp, OpenStreetMap, airline data sources or {CONTACT.websiteDisplay} take you to sites with their
        own privacy policies.
      </p>

      <h2>Changes and contact</h2>
      <p>
        If this policy changes, the date at the top will change. Questions: <Link href="/contact">contact us</Link> or
        call {CONTACT.phoneDisplay}.
      </p>
    </StaticPage>
  );
}
