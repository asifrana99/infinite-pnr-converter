import Link from "next/link";
import { CONTACT } from "@/lib/content/contact";

/** An unknown, removed or not yet published hotel. It never says which, so drafts stay private. */
export default function HotelNotFound() {
  const button =
    "inline-flex h-11 items-center rounded-lg px-5 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-brand/40";
  return (
    <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-4 py-16 text-center sm:px-6">
      <p className="text-sm font-semibold tracking-wide text-brand uppercase">Hotels</p>
      <h1 className="mt-2 text-3xl font-semibold text-navy">This hotel is not available</h1>
      <p className="mx-auto mt-3 max-w-xl text-slate-700">
        It may not be published yet, or it may have been removed. We only show hotels after our staff have checked their
        details and sources.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/hotels/makkah" className={`${button} bg-navy text-white hover:bg-navy-700`}>
          Makkah hotels
        </Link>
        <Link href="/hotels/madinah" className={`${button} bg-navy text-white hover:bg-navy-700`}>
          Madinah hotels
        </Link>
        <a
          href={`https://wa.me/${CONTACT.whatsapp}`}
          className={`${button} border bg-white text-navy hover:bg-brand-50`}
        >
          WhatsApp {CONTACT.phoneDisplay}
        </a>
      </div>
    </main>
  );
}
