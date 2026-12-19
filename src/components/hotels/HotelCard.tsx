import { Bus, DoorOpen, Footprints, MapPin } from "lucide-react";
import Link from "next/link";
import {
  accessText,
  askDistance,
  calculatedText,
  categoryLabel,
  distancesOf,
  locationText,
  shuttleText,
  STARS_DIFFER,
} from "@/lib/hotels/labels";
import { hotelPath } from "@/lib/site";
import type { PublicHotel } from "@/types/hotel";
import { HotelPhoto } from "./HotelPhoto";
import { ShortlistToggle } from "./ShortlistToggle";

const badge = "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium";

export function HotelBadges({ hotel }: { hotel: PublicHotel }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <span className={`${badge} bg-navy text-white`}>{categoryLabel(hotel.category)}</span>
      {/* "3 Star" next to "Stars not listed" would contradict itself. */}
      {(hotel.officialStars !== null || hotel.category === "economy") && (
        <span className={`${badge} border border-slate-300 bg-white text-slate-700`}>
          {hotel.officialStars === null ? (
            "Stars not listed"
          ) : (
            <>
              <span aria-hidden>{hotel.officialStars}★</span>
              <span className="sr-only">Listed as {hotel.officialStars} star</span>
            </>
          )}
        </span>
      )}
      {hotel.status === "renovating" && (
        <span className={`${badge} border border-slate-300 bg-slate-100 text-slate-800`}>Under renovation</span>
      )}
      {hotel.starsDiffer && <p className="w-full text-xs text-slate-600">{STARS_DIFFER}</p>}
    </div>
  );
}

/** Every published distance with its source, then our own calculated one. */
export function HotelDistance({ hotel }: { hotel: PublicHotel }) {
  const distances = distancesOf(hotel);
  const calculated = calculatedText(hotel);
  return (
    <div>
      {distances.map(({ text, credit }, i) => (
        <div key={i} className={i ? "mt-1.5" : ""}>
          <p className="font-semibold text-navy">{text}</p>
          <p className="text-xs text-slate-600">{credit}</p>
        </div>
      ))}
      {!distances.length && <p className="font-semibold text-navy">{askDistance()}</p>}
      {calculated && <p className="mt-1 text-xs text-slate-600">{calculated}</p>}
    </div>
  );
}

export function HotelAccessLine({ hotel }: { hotel: PublicHotel }) {
  const Icon = hotel.access === "shuttle-only" || (!hotel.access && hotel.shuttle?.available) ? Bus : Footprints;
  const access = accessText(hotel);
  const shuttle = shuttleText(hotel);
  if (!access) return null;
  return (
    <div className="flex items-start gap-1.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
      <div className="min-w-0 break-words">
        <p className="font-medium text-slate-800">{access}</p>
        {shuttle && <p className="text-xs text-slate-600">Shuttle: {shuttle}</p>}
      </div>
    </div>
  );
}

export function HotelCard({ hotel }: { hotel: PublicHotel }) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl border bg-white shadow-sm">
      <HotelPhoto hotel={hotel} />
      <div className="flex flex-1 flex-col gap-3 p-4 text-sm">
        <div>
          <h3 className="text-base leading-snug font-semibold break-words text-navy">
            <Link
              href={hotelPath(hotel.slug)}
              className="rounded underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-brand/40"
            >
              {hotel.name}
            </Link>
          </h3>
          {hotel.nameAr && (
            <p lang="ar" dir="rtl" className="mt-0.5 text-left text-slate-700">
              {hotel.nameAr}
            </p>
          )}
          <div className="mt-2">
            <HotelBadges hotel={hotel} />
          </div>
        </div>
        <p className="flex items-start gap-1.5 text-slate-700">
          <MapPin className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
          <span className="min-w-0 break-words">{locationText(hotel)}</span>
        </p>
        <div className="rounded-lg bg-brand-50 px-3 py-2 break-words">
          <HotelDistance hotel={hotel} />
        </div>
        <HotelAccessLine hotel={hotel} />
        {hotel.nearestGate && (
          <p className="flex items-start gap-1.5 text-slate-700">
            <DoorOpen className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
            <span className="min-w-0 break-words">Nearest gate: {hotel.nearestGate}</span>
          </p>
        )}
        <div className="mt-auto border-t pt-1">
          <ShortlistToggle hotel={hotel} />
        </div>
      </div>
    </article>
  );
}
