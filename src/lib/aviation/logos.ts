import manifest from "../../../data/logos.json";

/** One self-hosted logo: public/airlines/{iata}.png, written by `npm run logos:import`. */
export interface LogoEntry {
  /** Site path, e.g. /airlines/ek.png */
  file: string;
  /** Content hash (sha256, hex prefix); used to bust caches when a logo is replaced. */
  hash: string;
}

const LOGOS = (manifest as { logos: Record<string, LogoEntry> }).logos;

/** Logo for an airline code, or undefined (the caller shows the navy code badge instead). */
export function airlineLogo(code: string | undefined): (LogoEntry & { src: string }) | undefined {
  if (!code) return undefined;
  const e = LOGOS[code.trim().toUpperCase()];
  return e ? { ...e, src: `${e.file}?v=${e.hash.slice(0, 10)}` } : undefined;
}

export const hasAirlineLogo = (code: string): boolean => airlineLogo(code) !== undefined;

/** Codes that have a logo. */
export const logoCodes = (): string[] => Object.keys(LOGOS);
