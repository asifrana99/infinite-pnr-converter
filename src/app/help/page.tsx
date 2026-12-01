import type { Metadata } from "next";
import Link from "next/link";
import { StaticPage } from "@/components/content/StaticPage";
import { ISSUE_HELP } from "@/lib/pnr/issues";

export const metadata: Metadata = {
  title: "How to use the PNR Converter – Help",
  description:
    "Step-by-step guide: copy a PNR from Amadeus, Sabre, Galileo or Worldspan, check the converted itinerary, correct assumed dates, and send it by WhatsApp, PDF or print.",
  alternates: { canonical: "/help" },
};

function Shot({ src, alt, caption }: { src: string; alt: string; caption: string }) {
  return (
    <figure className="my-4">
      {/* eslint-disable-next-line @next/next/no-img-element -- static screenshot */}
      <img
        src={src}
        alt={alt}
        width={1200}
        height={750}
        loading="lazy"
        className="w-full rounded-xl border bg-white shadow-sm"
      />
      <figcaption className="mt-2 text-sm text-slate-600">{caption}</figcaption>
    </figure>
  );
}

export default function HelpPage() {
  const common = ["UNSUPPORTED_SEGMENT_LINE", "UNKNOWN_AIRPORT", "ARRIVAL_DATE_ASSUMED", "MIXED_FORMATS"] as const;
  return (
    <StaticPage
      title="How to use the PNR Converter"
      path="/help"
      intro="From your GDS screen to a clean itinerary for your client in four steps."
    >
      <h2>1. Copy the booking from your GDS</h2>
      <p>
        Display the booking as you normally do and select everything from the passenger names down to the last numbered
        flight line. Extra lines such as contact, ticketing or SSR lines are fine: the converter skips them.
      </p>
      <ul>
        <li>
          <strong>Amadeus:</strong> retrieve the PNR (for example with <code>RT</code>) and copy the name and flight
          lines.
        </li>
        <li>
          <strong>Sabre:</strong> display the PNR (for example <code>*A</code>) or the itinerary only (<code>*I</code>).
        </li>
        <li>
          <strong>Galileo / Travelport:</strong> display the booking (for example <code>*R</code>) and copy the name and
          flight lines.
        </li>
        <li>
          <strong>Worldspan:</strong> display the booking and copy the name and flight lines.
        </li>
      </ul>
      <p>
        Galileo and Worldspan support is still experimental. If a layout does not convert, please{" "}
        <Link href="/contact">send us the flight lines</Link> with names and booking references removed.
      </p>

      <h2>2. Paste and check</h2>
      <p>
        Paste into the box on the <Link href="/">converter page</Link>. It converts as you type. The badge above the box
        shows which system the layout looks like, for example <em>Amadeus · likely</em>. If anything needs your
        attention, a panel lists it with a <em>Line</em> button that highlights the line in your paste.
      </p>
      <Shot
        src="/help/converter.png"
        alt="The converter with an Amadeus booking pasted on the left and the converted itinerary on the right"
        caption="Paste on the left; the itinerary appears on the right, grouped into outbound and return."
      />

      <h2>3. Correct anything assumed</h2>
      <p>
        GDS lines often leave out the arrival day. When the converter has to assume it, the flight shows an orange{" "}
        <em>Arrival date assumed · check</em> label. Click it, or <em>Edit</em> on any flight, to set the airports,
        times or arrival day; durations and connections are recalculated straight away.
      </p>
      <Shot
        src="/help/edit.png"
        alt="A flight card with the edit form open, showing From, To, Departs, Arrives and Arrival date fields"
        caption="Confirming an assumed arrival date removes the warning."
      />

      <h2>4. Send it to your client</h2>
      <ul>
        <li>
          <strong>Copy itinerary</strong> or <strong>Download .txt</strong> for email and messaging.
        </li>
        <li>
          <strong>Share via WhatsApp</strong> opens WhatsApp with the itinerary as a message. Add the client&apos;s
          number to open their chat directly.
        </li>
        <li>
          <strong>Download PDF</strong> for a branded, printable itinerary you can attach anywhere.
        </li>
        <li>
          <strong>Print</strong> prints only the itinerary.
        </li>
      </ul>
      <p>
        Open <em>Agency branding</em> to put your agency name, phone, website, logo and a note for the client on every
        itinerary, and <em>Display options</em> to choose what is shown (for example the 12-hour clock or masked names).
      </p>
      <Shot
        src="/help/share.png"
        alt="The Send to your client panel with copy, PDF, text, print and WhatsApp buttons"
        caption="All the ways to send the itinerary."
      />

      <h2>When something does not look right</h2>
      <dl className="space-y-4">
        {common.map((code) => (
          <div key={code}>
            <dt className="font-semibold text-navy">{ISSUE_HELP[code].title}</dt>
            <dd className="text-slate-700">{ISSUE_HELP[code].hint}</dd>
          </div>
        ))}
        <div>
          <dt className="font-semibold text-navy">The year is wrong</dt>
          <dd className="text-slate-700">
            GDS dates have no year. The converter uses the next date that has not passed; a booking for a date earlier
            this year will show next year.
          </dd>
        </div>
      </dl>

      <h2>Looking up a code</h2>
      <p>
        Use the <Link href="/airlines">airline</Link> and <Link href="/airports">airport</Link> directories to find any
        code. Click a code to copy it.
      </p>
    </StaticPage>
  );
}
