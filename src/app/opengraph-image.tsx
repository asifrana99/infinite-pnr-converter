/** Share image for every page that has no closer one. */
import { shareImage, SHARE_SIZE } from "@/lib/shareImage";

export const alt = "Infinite Journey PNR Converter: turn GDS bookings into clear itineraries";
export const size = SHARE_SIZE;
export const contentType = "image/png";

export default function OpengraphImage() {
  return shareImage({
    title: "PNR Converter",
    text: "Amadeus, Sabre, Galileo and Worldspan bookings to a clear itinerary. Free, and it runs in your browser.",
    tags: ["PDF", "WhatsApp", "Airline and airport codes"],
  });
}
