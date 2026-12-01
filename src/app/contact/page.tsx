import type { Metadata } from "next";
import { Globe, MessageCircle, Phone } from "lucide-react";
import { StaticPage } from "@/components/content/StaticPage";
import { ContactForm } from "@/components/content/ContactForm";
import { CONTACT } from "@/lib/content/contact";

export const metadata: Metadata = {
  title: "Contact Infinite Journey – PNR Converter",
  description: `Questions, feedback or a PNR layout that does not convert? Call ${CONTACT.phoneDisplay}, message us on WhatsApp or write to us.`,
  alternates: { canonical: "/contact" },
};

/** The form appears only when a forwarding endpoint is configured (CONTACT_FORM_ENDPOINT at build time). */
const formEnabled = Boolean(process.env.CONTACT_FORM_ENDPOINT);

export default function ContactPage() {
  const cards = [
    { icon: Phone, title: "Call", text: CONTACT.phoneDisplay, href: `tel:${CONTACT.phoneTel}` },
    { icon: MessageCircle, title: "WhatsApp", text: CONTACT.phoneDisplay, href: `https://wa.me/${CONTACT.whatsapp}` },
    { icon: Globe, title: "Website", text: CONTACT.websiteDisplay, href: CONTACT.website },
  ];
  return (
    <StaticPage
      title="Contact"
      path="/contact"
      intro="Questions about the converter, a PNR layout that does not convert correctly, or a flight booking? Get in touch with Infinite Journey."
    >
      <ul className="!mt-0 grid gap-3 sm:grid-cols-3">
        {cards.map(({ icon: Icon, title, text, href }) => (
          <li key={title} className="!ml-0 list-none">
            <a
              href={href}
              className="flex h-full flex-col gap-1 rounded-xl border bg-white p-4 !no-underline shadow-sm outline-none hover:border-brand/40 focus-visible:ring-3 focus-visible:ring-brand/25"
            >
              <Icon className="size-5 text-brand" aria-hidden />
              <span className="font-semibold text-navy">{title}</span>
              <span className="text-sm text-slate-700">{text}</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="text-sm text-slate-600">
        Reporting a layout the converter cannot read? Remove passenger names, ticket numbers and the booking reference
        first, and send only the flight lines.
      </p>
      <h2>Send a message</h2>
      {formEnabled ? (
        <ContactForm />
      ) : (
        <p>The online form is not available yet. Please call or message us on WhatsApp using the details above.</p>
      )}
    </StaticPage>
  );
}
