import type { Ref } from "react";
import { Building2 } from "lucide-react";
import { DEFAULT_AGENCY, type AgencyProfile } from "@/lib/agency/profile";
import {
  accessText,
  askDistance,
  calculatedText,
  categoryLabel,
  CITY,
  distancesOf,
  locationText,
  shuttleText,
  STARS_DIFFER,
} from "@/lib/hotels/labels";
import { agencyContact, SHARE_DISCLAIMER } from "@/lib/hotels/share";
import type { HotelCity, PublicHotel } from "@/types/hotel";

/** The branded list that "Copy image" turns into a PNG. It is never shown on the page itself. */
export function HotelShareView({
  city,
  hotels,
  agency,
  ref,
}: {
  city: HotelCity;
  hotels: PublicHotel[];
  agency: AgencyProfile;
  ref?: Ref<HTMLDivElement>;
}) {
  const name = agency.name.trim();
  const brandLogo = !agency.logoDataUrl && name === DEFAULT_AGENCY.name;
  const contact = agencyContact(agency).join(" · ");
  return (
    <div ref={ref} className="space-y-3 bg-white text-sm text-slate-800">
      <header className="flex items-center justify-between gap-4 rounded-xl bg-navy p-4 text-white">
        <div className="flex min-w-0 items-center gap-3">
          {(agency.logoDataUrl || brandLogo) && (
            // eslint-disable-next-line @next/next/no-img-element -- self-hosted logo, or a data URL chosen by the agent
            <img
              src={agency.logoDataUrl ?? "/brand/infinite-journey-logo-white.png"}
              alt=""
              className={
                agency.logoDataUrl ? "h-10 w-auto max-w-32 rounded bg-white object-contain p-1" : "h-14 w-auto shrink-0"
              }
            />
          )}
          <div className="min-w-0 [overflow-wrap:anywhere]">
            {name && !brandLogo && <p className="text-lg font-semibold">{name}</p>}
            {contact && <p className="text-blue-100">{contact}</p>}
          </div>
        </div>
        <p className="shrink-0 text-right font-semibold tracking-wide uppercase">
          Hotel options
          <span className="block font-normal text-blue-100">{CITY[city].name}</span>
        </p>
      </header>
      {hotels.map((h) => {
        const calculated = calculatedText(h);
        const shuttle = shuttleText(h);
        return (
          <div key={h.slug} className="flex gap-4 rounded-xl border p-3">
            <div className="w-[176px] shrink-0">
              {h.image ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element -- self-hosted photo */}
                  <img src={h.image.thumb} alt="" className="h-[110px] w-full rounded-lg object-cover" />
                  <p className="mt-1 text-[10px] leading-tight text-slate-500">
                    Photo: {h.image.credit} ({h.image.licence})
                  </p>
                </>
              ) : (
                <div className="flex h-[110px] w-full flex-col items-center justify-center gap-1 rounded-lg bg-navy text-blue-100">
                  <Building2 className="size-8" />
                  <p className="text-[10px]">Photo not available</p>
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-0.5 [overflow-wrap:anywhere]">
              <p className="text-base font-semibold text-navy">{h.name}</p>
              <p className="font-medium text-brand">
                {categoryLabel(h.category)}
                {h.officialStars !== null && ` · ${h.officialStars}★`}
              </p>
              {h.starsDiffer && <p className="text-xs text-slate-600">{STARS_DIFFER}</p>}
              <p>{[locationText(h), accessText(h)].filter(Boolean).join(" · ")}</p>
              {distancesOf(h).map((d, i) => (
                <div key={i}>
                  <p className="font-semibold text-navy">{d.text}</p>
                  <p className="text-xs text-slate-600">{d.credit}</p>
                </div>
              ))}
              {!h.published.length && <p className="font-semibold text-navy">{askDistance(name)}</p>}
              {calculated && <p className="text-xs text-slate-600">{calculated}</p>}
              {h.nearestGate && <p>Nearest gate: {h.nearestGate}</p>}
              {shuttle && <p>Shuttle: {shuttle}</p>}
            </div>
          </div>
        );
      })}
      <footer className="flex justify-between gap-4 border-t pt-2 text-xs text-slate-600">
        <p>{SHARE_DISCLAIMER}</p>
        <p className="shrink-0">Developed by ASIF RANA · masif.tech</p>
      </footer>
    </div>
  );
}
