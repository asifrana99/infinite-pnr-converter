import type { Itinerary } from "@/types/itinerary";
import type { DisplayOptions } from "@/lib/display/options";
import type { AgencyProfile } from "@/lib/agency/profile";
import { formatShortDate } from "@/lib/format/dates";
import { airlineLogo } from "@/lib/aviation/logos";

/**
 * Self-hosted logos of the airlines in this itinerary, as data URLs. A logo that cannot be fetched is left
 * out, so the PDF shows the text badge for it instead of failing or leaving a gap.
 */
async function loadAirlineLogos(it: Itinerary): Promise<Record<string, string>> {
  const codes = [...new Set(it.segments.map((s) => s.airlineCode))];
  const entries = await Promise.all(
    codes.map(async (code) => {
      const logo = airlineLogo(code);
      if (!logo) return null;
      try {
        const res = await fetch(logo.src);
        if (!res.ok || !(res.headers.get("content-type") ?? "").startsWith("image/png")) return null;
        const blob = await res.blob();
        const url = await new Promise<string>((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(r.result as string);
          r.onerror = () => reject(r.error);
          r.readAsDataURL(blob);
        });
        return [code, url] as const;
      } catch {
        return null;
      }
    }),
  );
  return Object.fromEntries(entries.filter((e) => e !== null));
}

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
  const airlineLogos = options.airlineLogo ? await loadAirlineLogos(itinerary) : {};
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
      airlineLogos={airlineLogos}
    />,
  ).toBlob();
}
