import type { Airline } from "../../src/types/airline";
import type { CountryIndex } from "./countries";

export interface AirlineOverrides {
  verifiedAt: string;
  upsert: { iata: string; icao?: string; name: string; callsign?: string; countryCode: string }[];
  remove: { iata: string; name: string; reason: string }[];
}

export interface AirlineBuildReport {
  rows: number;
  malformedRows: number;
  /** Rows with shifted callsign/country columns that were repaired. */
  repairedRows: string[];
  activeWithIata: number;
  removedCeased: string[];
  replacedByCurated: string[];
  exactDuplicatesMerged: number;
  unmatchedCountries: Record<string, number>;
  /** IATA codes that still map to more than one record (UI must handle; preferred record listed first). */
  sharedCodes: string[];
}

const clean = (v: string | undefined) => {
  const t = v?.trim();
  return t && t !== "-" && t.toUpperCase() !== "N/A" ? t : undefined;
};

/** Order for records sharing a code: curated first, then with ICAO, then with callsign, then name. */
export function airlineRank(a: Airline, b: Airline) {
  return (
    Number(b.source === "curated") - Number(a.source === "curated") ||
    Number(!!b.icao) - Number(!!a.icao) ||
    Number(!!b.callsign) - Number(!!a.callsign) ||
    a.name.localeCompare(b.name, "en")
  );
}

/** OpenFlights airlines.dat rows: id, name, alias, iata, icao, callsign, country, active. */
export function buildAirlines(input: { rows: string[][]; overrides: AirlineOverrides; countries: CountryIndex }): {
  airlines: Airline[];
  report: AirlineBuildReport;
} {
  const report: AirlineBuildReport = {
    rows: input.rows.length,
    malformedRows: 0,
    repairedRows: [],
    activeWithIata: 0,
    removedCeased: [],
    replacedByCurated: [],
    exactDuplicatesMerged: 0,
    unmatchedCountries: {},
    sharedCodes: [],
  };
  let list: Airline[] = [];
  const seen = new Set<string>();
  for (const r of input.rows) {
    if (r.length !== 8) {
      report.malformedRows++;
      continue;
    }
    const [, name, , iata, icao, rawCallsign, rawCountry, active] = r;
    // Source error: a name suffix (" Inc.", " S.A.") spilled into the callsign column, pushing the
    // callsign into the country column. Repair it instead of shipping "ALASKA" as a country.
    if (active !== "Y" || !/^[A-Z0-9]{2}$/.test(iata) || /^\d\d$/.test(iata) || !clean(name)) continue;
    report.activeWithIata++;
    const shifted =
      rawCallsign.startsWith(" ") &&
      /[A-Z]/.test(rawCountry) &&
      rawCountry === rawCountry.toUpperCase() &&
      !input.countries.resolve(rawCountry);
    const callsign = shifted ? rawCountry : rawCallsign;
    const country = shifted ? "" : rawCountry;
    if (shifted) report.repairedRows.push(`${iata} ${name}`);
    const icaoOk = clean(icao);
    const rec: Airline = {
      iata,
      icao: icaoOk && /^[A-Z]{3}$/.test(icaoOk) ? icaoOk : undefined,
      name: clean(name)!,
      callsign: clean(callsign),
      country: clean(country),
      source: "openflights",
    };
    const key = `${rec.iata}|${rec.icao ?? ""}|${rec.name.toLowerCase()}`;
    if (seen.has(key)) {
      report.exactDuplicatesMerged++;
      continue;
    }
    seen.add(key);
    list.push(rec);
  }

  // Ceased airlines.
  list = list.filter((a) => {
    const hit = input.overrides.remove.find(
      (x) => x.iata === a.iata && a.name.toLowerCase().includes(x.name.toLowerCase()),
    );
    if (hit) report.removedCeased.push(`${a.iata} ${a.name} (${hit.reason})`);
    return !hit;
  });

  // Curated records replace every OpenFlights record with the same code.
  for (const o of input.overrides.upsert) {
    list = list.filter((a) => {
      if (a.iata !== o.iata) return true;
      report.replacedByCurated.push(`${a.iata}: "${a.name}" -> "${o.name}"`);
      return false;
    });
    list.push({
      iata: o.iata,
      icao: o.icao,
      name: o.name,
      callsign: o.callsign,
      countryCode: o.countryCode,
      country: input.countries.name(o.countryCode),
      source: "curated",
      verifiedAt: input.overrides.verifiedAt,
    });
  }

  // Country names -> ISO codes (OurAirports names are canonical).
  for (const a of list) {
    if (a.countryCode) continue;
    const code = input.countries.resolve(a.country);
    if (code) {
      a.countryCode = code;
      a.country = input.countries.name(code);
    } else if (a.country) report.unmatchedCountries[a.country] = (report.unmatchedCountries[a.country] ?? 0) + 1;
  }

  list.sort((a, b) => a.iata.localeCompare(b.iata) || airlineRank(a, b));
  const counts = new Map<string, number>();
  for (const a of list) counts.set(a.iata, (counts.get(a.iata) ?? 0) + 1);
  report.sharedCodes = [...counts]
    .filter(([, n]) => n > 1)
    .map(
      ([code]) =>
        `${code}: ${list
          .filter((a) => a.iata === code)
          .map((a) => a.name)
          .join(" | ")}`,
    );
  // Drop undefined keys so the JSON stays small.
  return { airlines: list.map((a) => JSON.parse(JSON.stringify(a)) as Airline), report };
}
