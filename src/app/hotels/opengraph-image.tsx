/** Share image for the hotel pages, and for a hotel without a photo of its own. */
import { shareImage, SHARE_SIZE } from "@/lib/shareImage";

export const alt = "Infinite Journey: Makkah and Madinah hotels for Umrah agents";
export const size = SHARE_SIZE;
export const contentType = "image/png";

export default function OpengraphImage() {
  return shareImage({
    title: "Makkah and Madinah hotels",
    text: "For Umrah agents: compare category, distance and access. Every distance shows its source.",
    tags: ["Walking or shuttle", "Sources shown", "Share a shortlist"],
  });
}
