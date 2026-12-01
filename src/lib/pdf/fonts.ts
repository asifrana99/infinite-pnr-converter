import { Font } from "@react-pdf/renderer";

export const PDF_FONT = "Inter";
export const PDF_FONT_FILES = { regular: "Inter-Regular.ttf", semibold: "Inter-SemiBold.ttf" } as const;

let registered = false;

/**
 * Embed Inter (SIL OFL 1.1; covers Latin incl. common diacritics, arrows, Turkish and Polish letters)
 * so the PDF text is real, selectable and looks the same on every device.
 * `src(file)` maps a font file name to a URL (browser) or a path (Node tests).
 */
export function registerPdfFonts(src: (file: string) => string) {
  if (registered) return;
  Font.register({
    family: PDF_FONT,
    fonts: [
      { src: src(PDF_FONT_FILES.regular), fontWeight: 400 },
      { src: src(PDF_FONT_FILES.semibold), fontWeight: 600 },
    ],
  });
  // Never hyphenate names, codes or cities.
  Font.registerHyphenationCallback((word) => [word]);
  registered = true;
}
