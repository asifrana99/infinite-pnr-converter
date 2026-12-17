import type { AgencyProfile } from "@/lib/agency/profile";
import { formatShortDate } from "@/lib/format/dates";
import type { HotelCity, PublicHotel } from "@/types/hotel";

/** Self-hosted WebP -> JPEG data URL, because react-pdf cannot read WebP. null when the photo cannot be used. */
async function photoAsJpeg(src: string): Promise<string | null> {
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    return canvas.toDataURL("image/jpeg", 0.85);
  } catch {
    return null;
  }
}

/** Builds the shortlist PDF in the browser; react-pdf and the fonts load only when an agent asks for it. */
export async function buildHotelsPdf(city: HotelCity, hotels: PublicHotel[], agency: AgencyProfile) {
  const [{ pdf }, { HotelsPdf }, { registerPdfFonts }, photos] = await Promise.all([
    import("@react-pdf/renderer"),
    import("@/components/pdf/HotelsPdf"),
    import("./fonts"),
    Promise.all(hotels.map(async (h) => [h.slug, h.image ? await photoAsJpeg(h.image.thumb) : null] as const)),
  ]);
  registerPdfFonts((file) => `${window.location.origin}/fonts/${file}`);
  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return pdf(
    <HotelsPdf
      city={city}
      hotels={hotels}
      agency={agency}
      preparedOn={formatShortDate(today)}
      brandLogoSrc={`${window.location.origin}/brand/infinite-journey-logo-white.png`}
      photos={Object.fromEntries(photos.filter((p): p is readonly [string, string] => p[1] !== null))}
    />,
  ).toBlob();
}
