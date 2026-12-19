/** Web address of a free licence, so that a photo credit can link to it as the licences ask. */
export function licenceUrl(licence: string): string | null {
  const cc = /^CC (BY(?:-SA)?) (\d\.\d)$/.exec(licence);
  if (cc) return `https://creativecommons.org/licenses/${cc[1].toLowerCase()}/${cc[2]}/`;
  if (licence.startsWith("CC0")) return "https://creativecommons.org/publicdomain/zero/1.0/";
  if (licence === "Unsplash License") return "https://unsplash.com/license";
  if (licence === "Pexels License") return "https://www.pexels.com/license/";
  return null;
}
