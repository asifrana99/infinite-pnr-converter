import Link from "next/link";
import { DISCLAIMER } from "@/lib/hotels/labels";

/** The disclaimer every hotels page carries. */
export function HotelNotice() {
  return (
    <p className="mt-10 rounded-xl border bg-white p-4 text-sm text-slate-700">
      {DISCLAIMER}{" "}
      <Link href="/terms#hotels" className="text-brand underline underline-offset-4">
        Hotel information and photo terms
      </Link>
    </p>
  );
}
