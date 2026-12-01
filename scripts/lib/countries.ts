import type { Country } from "../../src/types/airport";

/** OpenFlights country spellings that differ from OurAirports names. Key: lower-case OpenFlights name. */
export const COUNTRY_ALIASES: Record<string, string> = {
  "republic of korea": "KR",
  "democratic people's republic of korea": "KP",
  "russian federation": "RU",
  "hong kong sar of china": "HK",
  macao: "MO",
  reunion: "RE",
  "ivory coast": "CI",
  "lao peoples democratic republic": "LA",
  macedonia: "MK",
  "syrian arab republic": "SY",
  burma: "MM",
  "congo (kinshasa)": "CD",
  "congo (brazzaville)": "CG",
  "sao tome and principe": "ST",
  "canadian territories": "CA",
  türkiye: "TR",
  turkiye: "TR",
};

export const slugify = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Flag emoji from an ISO 3166-1 alpha-2 code (regional indicator symbols). */
export const flagEmoji = (code: string) =>
  /^[A-Z]{2}$/.test(code) ? String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65)) : "";

export class CountryIndex {
  private byName = new Map<string, string>();
  constructor(readonly names: ReadonlyMap<string, string>) {
    for (const [code, name] of names) this.byName.set(name.toLowerCase(), code);
  }
  /** Country code for a free-text country name, or undefined (never guessed). */
  resolve(name: string | undefined): string | undefined {
    const n = name?.trim().toLowerCase();
    if (!n) return undefined;
    return this.byName.get(n) ?? COUNTRY_ALIASES[n];
  }
  name(code: string) {
    return this.names.get(code);
  }
}

export function buildCountries(
  names: ReadonlyMap<string, string>,
  airports: { countryCode: string; type?: string }[],
  airlines: { countryCode?: string }[],
): { countries: Country[]; problems: string[] } {
  const count = (list: { countryCode?: string }[]) => {
    const m = new Map<string, number>();
    for (const x of list) if (x.countryCode) m.set(x.countryCode, (m.get(x.countryCode) ?? 0) + 1);
    return m;
  };
  const ap = count(airports),
    major = count(airports.filter((a) => a.type === "large" || a.type === "medium")),
    al = count(airlines);
  const problems: string[] = [];
  const slugs = new Set<string>();
  const countries: Country[] = [];
  for (const [code, name] of names) {
    const airportsN = ap.get(code) ?? 0,
      airlinesN = al.get(code) ?? 0;
    if (!airportsN && !airlinesN) continue;
    const slug = slugify(name);
    if (slugs.has(slug)) problems.push(`Duplicate country slug "${slug}" (${code})`);
    slugs.add(slug);
    countries.push({
      code,
      name,
      slug,
      flag: flagEmoji(code),
      airports: airportsN,
      majorAirports: major.get(code) ?? 0,
      airlines: airlinesN,
    });
  }
  countries.sort((a, b) => a.name.localeCompare(b.name, "en"));
  return { countries, problems };
}
