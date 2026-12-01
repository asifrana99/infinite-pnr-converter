import type { Itinerary } from "@/types/itinerary";
import type { DisplayOptions } from "@/lib/display/options";
import type { AgencyProfile } from "@/lib/agency/profile";
import { formatShortDate } from "@/lib/format/dates";

/**
 * Builds the PDF in the browser. react-pdf, the component and the fonts are loaded only when the
 * agent asks for a PDF, so they never weigh on the converter page. Nothing is uploaded.
 */
export async function buildItineraryPdf(itinerary: Itinerary, options: DisplayOptions, agency: AgencyProfile) {
  const [{ pdf }, { ItineraryPdf }, { registerPdfFonts }] = await Promise.all([
    import("@react-pdf/renderer"),
    import("@/components/pdf/ItineraryPdf"),
    import("./fonts"),
  ]);
  registerPdfFonts((file) => `${window.location.origin}/fonts/${file}`);
  const d = new Date();
  const preparedOn = formatShortDate(
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`,
  );
  return pdf(
    <ItineraryPdf
      itinerary={itinerary}
      options={options}
      agency={agency}
      preparedOn={preparedOn}
      brandLogoSrc={`${window.location.origin}/brand/infinite-journey-logo-white.png`}
    />,
  ).toBlob();
}
