import { DISCLAIMER } from "@/lib/hotels/labels";

/** The disclaimer every hotels page carries. */
export function HotelNotice() {
  return <p className="mt-10 rounded-xl border bg-white p-4 text-sm text-slate-700">{DISCLAIMER}</p>;
}
