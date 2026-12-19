/** Text for sharing a hotel shortlist. Photos, the PDF and the image are handled by their own components. */
import { displayWebsite, type AgencyProfile } from "@/lib/agency/profile";
import type { HotelCity, PublicHotel } from "@/types/hotel";
import { accessText, categoryLabel, CITY, locationText, mainDistance, shuttleText } from "./labels";

export const SHARE_DISCLAIMER = "Distances are indicative; please confirm before booking.";

/** "4 star", or the category when no star rating is listed. */
export const starText = (h: PublicHotel) =>
  h.officialStars === null ? categoryLabel(h.category) : `${h.officialStars} star`;

export const agencyContact = (a: AgencyProfile) =>
  [a.phone.trim(), a.website.trim() && displayWebsite(a.website.trim())].filter(Boolean);

/** WhatsApp message (*bold* is WhatsApp markup). It never claims that a file is attached: a link cannot carry one. */
export function hotelsWhatsappMessage(city: HotelCity, hotels: PublicHotel[], agency: AgencyProfile): string {
  const name = agency.name.trim();
  const out: string[] = [];
  if (name) out.push(`${city === "makkah" ? "🕋" : "🕌"} *${name.toUpperCase()}*`);
  out.push(`*HOTEL ${hotels.length === 1 ? "OPTION" : "OPTIONS"} – ${CITY[city].name.toUpperCase()}*`, "");
  hotels.forEach((h, i) => {
    const { text, credit } = mainDistance(h);
    out.push(`${hotels.length > 1 ? `${i + 1}) ` : ""}*${h.name}* (${starText(h)})`);
    out.push(`${locationText(h)} · ${accessText(h)}`);
    out.push(credit ? `Distance: ${text} (${credit.replace("Distance ", "")})` : text);
    if (h.nearestGate) out.push(`Nearest gate: ${h.nearestGate}`);
    const shuttle = shuttleText(h);
    if (shuttle) out.push(`Shuttle: ${shuttle}`);
    out.push("");
  });
  out.push(SHARE_DISCLAIMER);
  const contact = agencyContact(agency);
  if (contact.length) out.push("", "For bookings and assistance:", ...contact);
  return out.join("\n");
}

export const hotelsFileName = (city: HotelCity, ext: "pdf" | "png") => `Hotel_options_${CITY[city].name}.${ext}`;
