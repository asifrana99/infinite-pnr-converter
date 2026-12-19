import Link from "next/link";
import { CONTACT } from "@/lib/content/contact";
import { DISCLAIMER } from "@/lib/hotels/labels";

const link = "text-brand underline underline-offset-4";

/** The disclaimer every hotels page carries, with the ways to confirm a hotel with us. */
export function HotelNotice() {
  return (
    <div className="mt-10 rounded-xl border bg-white p-4 text-sm text-slate-700">
      <p>{DISCLAIMER}</p>
      <p className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
        <a href={`tel:${CONTACT.phoneTel}`} className={link}>
          Call {CONTACT.phoneDisplay}
        </a>
        <a href={`https://wa.me/${CONTACT.whatsapp}`} className={link}>
          WhatsApp {CONTACT.phoneDisplay}
        </a>
        <Link href="/terms#hotels" className={link}>
          Hotel information and photo terms
        </Link>
      </p>
    </div>
  );
}
