import { BadgeCheck, Building2, Bus, DoorOpen, Footprints, MapPin } from "lucide-react";
import {
  accessText,
  calculatedText,
  categoryLabel,
  distanceText,
  fullDate,
  locationText,
  shuttleText,
  sourceText,
} from "@/lib/hotels/labels";
import type { PublicHotel } from "@/types/hotel";

const badge = "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium";

export function HotelBadges({ hotel }: { hotel: PublicHotel }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <span className={`${badge} bg-navy text-white`}>{categoryLabel(hotel.category)}</span>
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
      {hotel.status === "renovating" && (
        <span className={`${badge} border border-slate-300 bg-slate-100 text-slate-800`}>Under renovation</span>
      )}
    </div>
  );
}

/** The published distance with its source, then our own calculated one. */
export function HotelDistance({ hotel }: { hotel: PublicHotel }) {
  const [first] = hotel.published;
  const calculated = calculatedText(hotel);
  return (
    <div>
      <p className="font-semibold text-navy">{distanceText(first, hotel.city)}</p>
      <p className="text-xs text-slate-600">Source: {sourceText(first)}</p>
      {calculated && <p className="mt-1 text-xs text-slate-600">{calculated}</p>}
    </div>
  );
}

export function HotelAccessLine({ hotel }: { hotel: PublicHotel }) {
  const Icon = hotel.access === "shuttle-only" ? Bus : Footprints;
  const shuttle = shuttleText(hotel);
  return (
    <div className="flex items-start gap-1.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
      <div className="min-w-0 break-words">
        <p className="font-medium text-slate-800">{accessText(hotel)}</p>
        {shuttle && <p className="text-xs text-slate-600">Shuttle: {shuttle}</p>}
      </div>
    </div>
  );
}

export function HotelCard({ hotel }: { hotel: PublicHotel }) {
  const { image } = hotel;
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl border bg-white shadow-sm">
      <div className="relative aspect-[8/5] bg-navy">
        {image ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- already resized, self-hosted WebP */}
            <img
              src={image.thumb}
              srcSet={`${image.thumb} 480w, ${image.file} 960w`}
              sizes="(min-width: 1280px) 330px, (min-width: 640px) 50vw, 100vw"
              alt={image.alt}
              width={480}
              height={300}
              loading="lazy"
              className="size-full object-cover"
            />
            <p className="absolute inset-x-0 bottom-0 truncate bg-navy/75 px-2 py-1 text-[11px] text-white">
              Photo: {image.credit} ({image.licence})
            </p>
          </>
        ) : (
          <div className="hero-bg flex size-full flex-col items-center justify-center gap-2 text-blue-100">
            <Building2 className="size-10" aria-hidden />
            <p className="text-xs">Photo not available</p>
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4 text-sm">
        <div>
          <h3 className="text-base leading-snug font-semibold break-words text-navy">{hotel.name}</h3>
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
        {hotel.verifiedBy && hotel.verifiedAt && (
          <p className="mt-auto flex items-start gap-1.5 border-t pt-3 text-xs font-medium text-brand">
            <BadgeCheck className="size-4 shrink-0" aria-hidden />
            Checked by {hotel.verifiedBy}, {fullDate(hotel.verifiedAt)}
          </p>
        )}
      </div>
    </article>
  );
}
