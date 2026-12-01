import type { Airport, AirportType } from "../../src/types/airport";

export interface MwggAirport {
  icao: string;
  iata: string;
  lat: number;
  lon: number;
  tz: string;
}
export interface AirportOverride {
  city?: string;
  name?: string;
  /** Only for zones verified by hand; every use is listed in the build report. */
  timeZone?: string;
  reason?: string;
}
export type TzSource = "mwgg" | "coordinates" | "country" | "override";

const TYPE_MAP: Record<string, AirportType> = {
  large_airport: "large",
  medium_airport: "medium",
  small_airport: "small",
  heliport: "heliport",
  seaplane_base: "seaplane",
};
const TYPE_RANK: Record<AirportType, number> = { large: 0, medium: 1, small: 2, seaplane: 3, heliport: 4 };
/** mwgg records further than this from the OurAirports position are not trusted for the time zone. */
const MAX_MATCH_KM = 30;

/** "Manchester, Greater Manchester" -> "Manchester"; "Paris (Orly, Val-de-Marne)" -> "Paris". */
export function cleanCity(municipality: string | undefined): string {
  return (municipality ?? "")
    .replace(/\s*\([^)]*\)\s*/g, " ")
    .split(",")[0]
    .trim();
}

export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const r = (d: number) => (d * Math.PI) / 180;
  const a =
    Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lon2 - lon1) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}

export interface ZoneTools {
  isValidZone: (zone: string) => boolean;
  /** True when two zones have the same UTC offset in January and July. */
  sameOffsets: (a: string, b: string) => boolean;
  /** Countries an IANA zone is used in (zone.tab + zone1970.tab); undefined if the zone is not listed. */
  zoneCountries: (zone: string) => ReadonlySet<string> | undefined;
  /** IANA zones listed for a country. */
  countryZones: (countryCode: string) => readonly string[];
}

export type ZoneDecision =
  | { zone: string; source: TzSource; note?: "in-country" | "single-zone-country" | "equivalent-offset" }
  | { zone: string; source: TzSource; note: "unresolved" }
  | null;

/**
 * Pick an airport's IANA zone from the mwgg value and the coordinate lookup, using the IANA
 * zone-to-country tables as the referee. Never invents a zone outside these candidates, except
 * when the country has exactly one zone.
 */
export function chooseZone(
  countryCode: string,
  candidates: { zone?: string; source: TzSource }[],
  t: ZoneTools,
): ZoneDecision {
  const valid = candidates.filter((c): c is { zone: string; source: TzSource } => !!c.zone && t.isValidZone(c.zone));
  const inCountry = valid.find((c) => t.zoneCountries(c.zone)?.has(countryCode));
  if (inCountry) return { ...inCountry, note: "in-country" };
  const own = t.countryZones(countryCode).filter((z) => t.isValidZone(z));
  // Country on a single offset (one zone, or several identical ones, e.g. MR: Nouakchott + Abidjan):
  // use the zone most specific to this country.
  if (own.length && own.every((z) => t.sameOffsets(z, own[0]))) {
    const size = (z: string) => t.zoneCountries(z)?.size ?? 99;
    const zone = [...own].sort((x, y) => size(x) - size(y) || x.localeCompare(y))[0];
    return { zone, source: "country", note: "single-zone-country" };
  }
  const equivalent = valid.find((c) => own.some((z) => t.sameOffsets(z, c.zone)));
  if (equivalent) return { ...equivalent, note: "equivalent-offset" };
  if (valid.length) return { ...valid[0], note: "unresolved" };
  return null;
}

export interface AirportBuildReport {
  candidates: number;
  duplicates: string[];
  invalidZones: string[];
  tzSources: Record<TzSource, number>;
  /** Both candidates in the airport country but with different UTC offsets (mwgg kept): review. */
  tzDisagreements: string[];
  /** A candidate from another country was rejected in favour of an in-country zone. */
  tzCorrectedByCountry: string[];
  /** No in-country candidate; the country has one zone, which was used. */
  tzSingleZoneCountry: string[];
  /** Zone not listed for the country, but its offsets match one of the country's zones: harmless. */
  tzEquivalentOffset: number;
  /** No candidate fits the country: needs a manual timeZone override. */
  tzUnresolved: string[];
  overridesApplied: string[];
  overridesUnused: string[];
}

export function buildAirports(
  input: {
    rows: Record<string, string>[];
    countryNames: ReadonlyMap<string, string>;
    mwgg: Record<string, MwggAirport>;
    tzFromCoords: (lat: number, lon: number) => string;
    overrides: Record<string, AirportOverride>;
  } & ZoneTools,
): { airports: Airport[]; report: AirportBuildReport } {
  const report: AirportBuildReport = {
    candidates: 0,
    duplicates: [],
    invalidZones: [],
    tzSources: { mwgg: 0, coordinates: 0, country: 0, override: 0 },
    tzDisagreements: [],
    tzCorrectedByCountry: [],
    tzSingleZoneCountry: [],
    tzEquivalentOffset: 0,
    tzUnresolved: [],
    overridesApplied: [],
    overridesUnused: [],
  };
  const mwggByIata = new Map<string, MwggAirport>();
  for (const m of Object.values(input.mwgg)) if (m.iata) mwggByIata.set(m.iata, m);

  // 1. Candidates: valid IATA code, not closed, known type.
  const best = new Map<string, Airport>();
  for (const r of input.rows) {
    const iata = r.iata_code?.trim();
    const type = TYPE_MAP[r.type];
    if (!iata || !/^[A-Z]{3}$/.test(iata) || !type) continue;
    report.candidates++;
    const lat = Number(r.latitude_deg),
      lon = Number(r.longitude_deg);
    const icao = [r.icao_code, r.gps_code, r.ident].map((x) => x?.trim()).find((x) => x && /^[A-Z]{4}$/.test(x));
    const a: Airport = {
      iata,
      icao,
      name: r.name.trim(),
      city: cleanCity(r.municipality) || r.name.trim(),
      country: input.countryNames.get(r.iso_country) ?? r.iso_country,
      countryCode: r.iso_country,
      lat: Math.round(lat * 1e4) / 1e4,
      lon: Math.round(lon * 1e4) / 1e4,
      timeZone: "",
      type,
      scheduledService: r.scheduled_service === "yes",
    };
    // 2. Duplicate IATA codes: keep the larger / scheduled airport and report the other.
    const prev = best.get(iata);
    if (prev) {
      const better =
        TYPE_RANK[a.type!] - TYPE_RANK[prev.type!] || Number(prev.scheduledService) - Number(a.scheduledService);
      const [keep, drop] = better < 0 ? [a, prev] : [prev, a];
      report.duplicates.push(`${iata}: kept "${keep.name}" (${keep.type}), dropped "${drop.name}" (${drop.type})`);
      best.set(iata, keep);
    } else best.set(iata, a);
  }

  // 3. Time zones.
  const out: Airport[] = [];
  for (const a of best.values()) {
    const label = `${a.iata} ${a.name} (${a.countryCode})`;
    const o = input.overrides[a.iata];
    if (o?.timeZone && input.isValidZone(o.timeZone)) {
      a.timeZone = o.timeZone;
      report.tzSources.override++;
    } else {
      const near = (m?: MwggAirport) => m && distanceKm(a.lat!, a.lon!, m.lat, m.lon) <= MAX_MATCH_KM;
      const byIcao = a.icao ? input.mwgg[a.icao] : undefined;
      const m = near(byIcao) ? byIcao : near(mwggByIata.get(a.iata)) ? mwggByIata.get(a.iata) : undefined;
      let coordZone: string | undefined;
      try {
        coordZone = input.tzFromCoords(a.lat!, a.lon!);
      } catch {
        coordZone = undefined;
      }
      const d = chooseZone(
        a.countryCode,
        [
          { zone: m?.tz, source: "mwgg" },
          { zone: coordZone, source: "coordinates" },
        ],
        input,
      );
      if (!d) {
        // Never ship an invalid or missing zone.
        report.invalidZones.push(`${label}: no valid zone (mwgg "${m?.tz ?? "-"}", coordinates "${coordZone ?? "-"}")`);
        continue;
      }
      a.timeZone = d.zone;
      report.tzSources[d.source]++;
      const other = [m?.tz, coordZone].filter((z): z is string => !!z && z !== d.zone && input.isValidZone(z));
      if (d.note === "in-country") {
        for (const z of other) {
          if (input.sameOffsets(z, d.zone)) continue;
          if (input.zoneCountries(z)?.has(a.countryCode))
            report.tzDisagreements.push(`${label}: ${d.zone} (${d.source}, kept) vs ${z}`);
          else report.tzCorrectedByCountry.push(`${label}: ${z} rejected (other country), ${d.zone} used`);
        }
      } else if (d.note === "single-zone-country")
        report.tzSingleZoneCountry.push(`${label}: ${d.zone} (candidates: ${[m?.tz, coordZone].join(", ")})`);
      else if (d.note === "equivalent-offset") report.tzEquivalentOffset++;
      else report.tzUnresolved.push(`${label}: ${d.zone} kept (candidates: ${[m?.tz, coordZone].join(", ")})`);
    }
    // 4. Curated field fixes.
    if (o) {
      if (o.city) a.city = o.city;
      if (o.name) a.name = o.name;
      report.overridesApplied.push(a.iata);
    }
    out.push(a);
  }
  report.overridesUnused = Object.keys(input.overrides).filter((k) => !report.overridesApplied.includes(k));
  out.sort((x, y) => x.iata.localeCompare(y.iata));
  return { airports: out, report };
}
