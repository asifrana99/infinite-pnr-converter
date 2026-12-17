import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import { verifiedText } from "@/lib/hotels/labels";
import { hotelPath } from "@/lib/site";
import type { PublicHotel } from "@/types/hotel";
import { HotelAccessLine, HotelBadges, HotelDistance } from "./HotelCard";
import { ShortlistToggle } from "./ShortlistToggle";

const COLUMNS = [
  ["Hotel", "w-[25%]"],
  ["Category", "w-[15%]"],
  ["Distance", "w-[25%]"],
  ["Access", "w-[17%]"],
  ["Area and street", "w-[18%]"],
] as const;
const td = "px-3 py-3 align-top break-words";

const Name = ({ hotel }: { hotel: PublicHotel }) => (
  <span className="font-semibold text-navy">
    <Link
      href={hotelPath(hotel.slug)}
      className="rounded underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-brand/40"
    >
      {hotel.name}
    </Link>
    {hotel.verifiedBy && (
      <>
        {" "}
        <BadgeCheck className="inline size-4 text-brand" aria-hidden />
        <span className="sr-only">{verifiedText(hotel)}</span>
      </>
    )}
  </span>
);
const Street = ({ hotel }: { hotel: PublicHotel }) => (
  <div>
    <p className="text-slate-800">{hotel.area}</p>
    <p className="text-xs text-slate-600">{hotel.street ?? "Street: Not listed"}</p>
  </div>
);

/** Compact view for fast scanning: a table from 768 px up, stacked rows on phones. It never scrolls sideways. */
export function HotelTable({ hotels, caption }: { hotels: PublicHotel[]; caption: string }) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-xl border bg-white shadow-sm md:block">
        <table className="w-full table-fixed border-collapse text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="border-b bg-surface text-left text-xs tracking-wide text-slate-600 uppercase">
            <tr>
              {COLUMNS.map(([title, width]) => (
                <th key={title} scope="col" className={`px-3 py-2.5 font-semibold ${width}`}>
                  {title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {hotels.map((h) => (
              <tr key={h.slug} className="border-b last:border-0">
                <th scope="row" className={`${td} text-left`}>
                  <Name hotel={h} />
                  <div className="font-normal">
                    <ShortlistToggle hotel={h} />
                  </div>
                </th>
                <td className={td}>
                  <HotelBadges hotel={h} />
                </td>
                <td className={td}>
                  <HotelDistance hotel={h} />
                </td>
                <td className={td}>
                  <HotelAccessLine hotel={h} />
                </td>
                <td className={td}>
                  <Street hotel={h} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="space-y-2 md:hidden">
        {hotels.map((h) => (
          <li key={h.slug} className="space-y-2 rounded-xl border bg-white p-3 text-sm break-words shadow-sm">
            <h3>
              <Name hotel={h} />
            </h3>
            <HotelBadges hotel={h} />
            <HotelDistance hotel={h} />
            <HotelAccessLine hotel={h} />
            <Street hotel={h} />
            <ShortlistToggle hotel={h} />
          </li>
        ))}
      </ul>
    </>
  );
}
