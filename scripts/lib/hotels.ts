/**
 * data/hotels/hotels.csv -> public hotel data. Only rows with publish=TRUE that pass every check are returned;
 * drafts and rejected rows appear in the report alone.
 */
import type { Hotel, HotelImage, PublicHotel, PublishedDistance } from "../../src/types/hotel";
import { calculate, publishedRatio, publishedVsCalculated, straightLineMeters } from "../../src/lib/hotels/distance";
import { OWN_SOURCE } from "../../src/lib/hotels/reference";
import { hotelSchema } from "../../src/lib/hotels/schema";
import { parseCsv } from "./csv";

const DIST_FIELDS = ["value", "unit", "from", "gate", "measure", "source", "url", "date"] as const;
const DIST_GROUPS = [1, 2] as const;

export const HOTEL_COLUMNS: readonly string[] = [
  // The short form: staff can paste just these and leave the rest of the row out.
  "publish",
  "name",
  "city",
  "category",
  "area",
  "distance",
  "access",
  // Everything else is optional.
  "street",
  "address_note",
  "slug",
  "name_ar",
  "official_stars",
  "stars_source",
  "stars_differ",
  "lat",
  "lon",
  ...DIST_GROUPS.flatMap((n) => DIST_FIELDS.map((f) => `dist${n}_${f}`)),
  "walk_minutes_published",
  "shuttle_available",
  "shuttle_frequency",
  "shuttle_hours",
  "shuttle_free",
  "shuttle_note",
  "nearest_gate",
  "details_source",
  "features",
  "website",
  "status",
  "notes",
];

export interface RowReport {
  /** Row number as the spreadsheet shows it. */
  row: number;
  slug: string;
  name: string;
  state: "published" | "draft" | "skipped";
  /** Why a publish=TRUE row was skipped, or what a draft still needs. */
  problems: string[];
  /** Worth a look, but does not stop publishing. */
  warnings: string[];
  conflicts: string[];
  /** Facts that are empty; the website leaves them out or says "Not listed". */
  missing: string[];
  /** From our online research, not from our own list. */
  research: boolean;
  /** Text that looks like a price. Prices must never be in this public file. */
  price?: string;
  missingImage: boolean;
  missingCoordinates: boolean;
  singleSource: boolean;
}
export interface BuildOptions {
  /** YYYY-MM-DD; dates after this are rejected. */
  today: string;
  images?: Readonly<Record<string, HotelImage>>;
  /** Tests only: accept "demo-" hotels. */
  allowDemo?: boolean;
}

const snake = (s: string) => s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
export const slugify = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** A header problem stops the build: every row would be read wrongly. */
function checkHeader(header: string[]) {
  if (header.length === 1 && header[0].includes(";"))
    throw new Error("hotels.csv uses semicolons. Save it as comma-separated CSV (UTF-8).");
  const missing = HOTEL_COLUMNS.filter((c) => !header.includes(c));
  const unknown = header.filter((c) => c && !HOTEL_COLUMNS.includes(c));
  const repeated = header.filter((c, i) => c && header.indexOf(c) !== i);
  const problems = [
    missing.length && `missing column(s): ${missing.join(", ")}`,
    unknown.length && `unknown column(s): ${unknown.join(", ")}`,
    repeated.length && `repeated column(s): ${repeated.join(", ")}`,
  ].filter(Boolean);
  if (problems.length) throw new Error(`hotels.csv header: ${problems.join("; ")}`);
}

const PRICE =
  /\b(?:SAR|PKR|USD|Rs\.?|riyals?|rupees?)\s*[\d,.]*\d|\d[\d,.]*\s*(?:SAR|PKR|USD|riyals?|rupees?)\b|[$£€]\s*\d|\b(?:price|rate)s?\s*[:=]?\s*\d/i;

/** "550-600 m", "1.2 km", "7 min walk" -> value, range and unit. */
export function parseDistance(s: string): { value: number; valueMax?: number; unit: "m" | "km" | "min-walk" } | null {
  const m = /^(\d+(?:\.\d+)?)(?:\s*(?:-|–|to)\s*(\d+(?:\.\d+)?))?\s*(m|km|min(?:utes?)?(?:[\s-]*walk)?)$/i.exec(
    s.replace(/(\d),(?=\d{3})/g, "$1").trim(),
  );
  if (!m) return null;
  const unit = m[3].toLowerCase();
  return {
    value: Number(m[1]),
    ...(m[2] ? { valueMax: Number(m[2]) } : {}),
    unit: unit === "m" || unit === "km" ? unit : "min-walk",
  };
}

/** "3 STAR" -> "3-star"; 1 and 2 star hotels are economy here. Left empty, the star rating decides, if there is one. */
const category = (s: string, stars: string) => {
  const c = choice(s);
  if (!c || /^(confirm|unconfirmed|(category-)?to-be-confirmed)$/.test(c))
    return /^[1-5]$/.test(stars) ? (Number(stars) <= 2 ? "economy" : `${stars}-star`) : "unconfirmed";
  return /^([12]-stars?|economy-plus)$/.test(c) ? "economy" : c.replace(/-stars$/, "-star");
};

/** "" -> undefined, TRUE/FALSE -> boolean, anything else -> the text itself, which the schema rejects. */
const bool = (s: string) => (!s ? undefined : /^(true|yes)$/i.test(s) ? true : /^(false|no)$/i.test(s) ? false : s);
const num = (s: string) => (!s ? undefined : /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : s);
const str = (s: string) => s || undefined;
const choice = (s: string) => str(s.toLowerCase().replace(/\s+/g, "-"));
const defined = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

function toCandidate(c: Record<string, string>) {
  const short = /^not listed$/i.test(c.distance) ? "" : c.distance;
  const quick = short ? parseDistance(short) : null;
  const groups = DIST_GROUPS.filter((n) => (n === 1 && quick) || DIST_FIELDS.some((f) => c[`dist${n}_${f}`]));
  const shuttle = defined({
    available: bool(c.shuttle_available),
    frequency: str(c.shuttle_frequency),
    hours: str(c.shuttle_hours),
    free: bool(c.shuttle_free),
    note: str(c.shuttle_note),
  });
  const features = c.features.split(/[|;]/).map((f) => f.trim());
  const slug = slugify(c.name);
  const own = (quick && !c.dist1_source) || c.dist1_source === OWN_SOURCE;
  return {
    groups,
    quick: !!quick,
    distanceProblem:
      short && !quick
        ? `distance: "${short}" must look like 600 m, 550-600 m, 1.2 km or 7 min walk`
        : quick && (c.dist1_value || c.dist1_unit)
          ? "distance: fill either distance or dist1_value and dist1_unit, not both"
          : null,
    value: defined({
      slug:
        c.slug ||
        (slug && (!c.city || slug.split("-").includes(c.city.toLowerCase()) ? slug : `${slug}-${slugify(c.city)}`)),
      name: str(c.name),
      nameAr: str(c.name_ar),
      city: choice(c.city),
      category: category(c.category, c.official_stars),
      officialStars: num(c.official_stars) ?? null,
      starsSource: str(c.stars_source),
      starsDiffer: bool(c.stars_differ) || undefined,
      area: str(c.area),
      street: str(c.street),
      addressNote: str(c.address_note),
      lat: num(c.lat),
      lon: num(c.lon),
      published: groups.map((n) => {
        const g = (f: (typeof DIST_FIELDS)[number]) => c[`dist${n}_${f}`];
        // The short form is our own figure, measured to the mosque, unless the dist1_ columns say otherwise.
        if (n === 1 && quick)
          return defined({
            ...quick,
            from: choice(g("from")) ?? (choice(c.city) === "madinah" ? "nabawi" : "haram"),
            gateName: str(g("gate")),
            measure: choice(g("measure")) ?? (quick.unit === "min-walk" ? "walking" : "unspecified"),
            sourceName: str(g("source")) ?? OWN_SOURCE,
            sourceUrl: str(g("url")),
            retrievedAt: str(g("date")),
          });
        const range = /^(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)$/.exec(g("value"));
        return defined({
          value: num(range ? range[1] : g("value")),
          valueMax: range ? Number(range[2]) : undefined,
          unit: choice(g("unit")),
          from: choice(g("from")),
          gateName: str(g("gate")),
          measure: choice(g("measure")) ?? "unspecified",
          sourceName: str(g("source")),
          sourceUrl: str(g("url")),
          retrievedAt: str(g("date")),
        });
      }),
      access: choice(c.access),
      walkMinutesPublished: num(c.walk_minutes_published),
      shuttle: Object.keys(shuttle).length ? shuttle : undefined,
      nearestGate: str(c.nearest_gate),
      detailsSource: str(c.details_source) ?? (own ? OWN_SOURCE : undefined),
      features: c.features ? features.filter(Boolean) : undefined,
      website: str(c.website),
      status: choice(c.status) ?? "active",
    }),
  };
}

const DIST_COLUMN: Record<string, string> = {
  gateName: "gate",
  sourceName: "source",
  sourceUrl: "url",
  retrievedAt: "date",
};
/** Schema path -> the CSV column staff know. */
function columnOf(path: readonly PropertyKey[], groups: readonly number[]): string {
  const [a, b, c] = path.map(String);
  if (a === "published") return b === undefined ? "dist1_value" : `dist${groups[Number(b)]}_${DIST_COLUMN[c] ?? c}`;
  if (a === "shuttle" && b) return `shuttle_${b}`;
  return snake(a ?? "row");
}

function problemsOf(value: unknown, groups: readonly number[], today: string): string[] {
  const r = hotelSchema.safeParse(value);
  const problems = (r.error?.issues ?? []).map((i) => {
    const at = i.path.reduce<unknown>((v, k) => (v as Record<PropertyKey, unknown> | undefined)?.[k], value);
    const column = columnOf(i.path, groups);
    if (i.code === "custom") return `${column}: ${i.message}`;
    if (at === undefined) return `${column}: is missing`;
    if (column === "official_stars") return `${column}: "${String(at)}" must be 1 to 5, or empty if unclassified`;
    if (i.code === "invalid_value") return `${column}: "${String(at)}" must be one of ${i.values.join(", ")}`;
    if (i.code === "invalid_type")
      return `${column}: "${String(at)}" must be ${i.expected === "boolean" ? "TRUE or FALSE" : `a ${i.expected}`}`;
    return `${column}: ${i.message}`;
  });
  const h = value as { published: { retrievedAt?: string }[] };
  h.published.forEach((d, i) => {
    if (d.retrievedAt && d.retrievedAt > today) problems.push(`dist${groups[i]}_date: is in the future`);
  });
  return [...new Set(problems)];
}

const show = (d: PublishedDistance) =>
  `${d.value}${d.valueMax ? `-${d.valueMax}` : ""} ${d.unit === "min-walk" ? "min walk" : d.unit} (${d.sourceName})`;

/** Two sources more than double apart. The website shows both with their sources; the report asks staff to check. */
export function sourceConflict([a, b]: readonly PublishedDistance[]): string | null {
  return a && b && publishedRatio(a, b) > 2 ? `sources disagree: ${show(a)} vs ${show(b)}` : null;
}

/** Published distances that disagree with our calculation (over 40%) or with each other. */
function conflictsOf(h: Pick<Hotel, "city" | "published" | "lat" | "lon">): string[] {
  const out: string[] = [];
  const straight = straightLineMeters(h);
  if (straight !== null)
    for (const d of h.published) {
      const off = publishedVsCalculated(d, straight);
      if (off > 0.4)
        out.push(
          `${show(d)} vs calculated ${straight} m straight line (${Math.round(off * 100)}% apart)` +
            (straight < 600 ? "; close to the mosque, so the source probably measured to a gate or the edge" : ""),
        );
    }
  const disagree = sourceConflict(h.published);
  if (disagree) out.push(disagree);
  return out;
}

export function buildHotels(csv: string, o: BuildOptions): { hotels: PublicHotel[]; rows: RowReport[] } {
  const [head = [], ...body] = parseCsv(csv.replace(/^\uFEFF/, ""));
  const header = head.map((h) => h.trim().toLowerCase());
  checkHeader(header);

  const hotels: PublicHotel[] = [];
  const rows: RowReport[] = [];
  const parsed = body.flatMap((cells, i) => {
    if (!cells.some((c) => c.trim())) return [];
    const c = Object.fromEntries(header.map((h, k) => [h, (cells[k] ?? "").trim()]));
    return [{ row: i + 2, c, extra: cells.slice(header.length).some((x) => x.trim()), ...toCandidate(c) }];
  });
  /** Rows to publish per slug. A research draft may share the slug of a published hotel. */
  const live = new Map<unknown, number>();
  for (const { c, value } of parsed)
    if (bool(c.publish) === true) live.set(value.slug, (live.get(value.slug) ?? 0) + 1);

  for (const { row, c, extra, value, groups, quick, distanceProblem } of parsed) {
    const publish = bool(c.publish);
    const slug = String(value.slug ?? "");
    const problems = problemsOf(value, groups, o.today).map((p) =>
      quick ? p.replace(/^dist1_value:/, "distance:") : p,
    );
    if (distanceProblem) problems.push(distanceProblem);
    // Drafts may be half filled: only compare what can be compared.
    const complete = (value.published as Partial<PublishedDistance>[]).every(
      (d) => typeof d.value === "number" && d.unit && d.measure && d.sourceName,
    );
    if (typeof publish === "string") problems.push(`publish: "${publish}" must be TRUE or FALSE`);
    if (extra) problems.push('row: more cells than columns; put text that contains a comma in "double quotes"');
    if (slug && (live.get(slug) ?? 0) > (publish === true ? 1 : 0))
      problems.push(`slug: "${slug}" is used by ${publish === true ? "more than one row" : "a published row"}`);
    if (value.status === "closed") problems.push("status: closed hotels are not shown");
    if (!o.allowDemo && /^demo(-|$)/i.test(slug)) problems.push("slug: demo rows are for tests only");

    const hotel = problems.length ? undefined : (hotelSchema.parse(value) satisfies Hotel);
    const warnings: string[] = [];
    const stars = value.officialStars;
    const group = String(value.category ?? "");
    if (typeof stars === "number" && group && (group === "economy" ? stars > 2 : !group.startsWith(`${stars}`)))
      warnings.push(`category "${group}" but official_stars is ${stars}`);

    const image = o.images?.[slug];
    if (publish === true && hotel) hotels.push({ ...hotel, ...calculate(hotel), ...(image ? { image } : {}) });
    const located = typeof value.lat === "number" && typeof value.lon === "number";
    const sources = new Set((value.published as Partial<PublishedDistance>[]).map((d) => d.sourceName));
    rows.push({
      row,
      slug,
      name: c.name,
      state: publish === true ? (hotel ? "published" : "skipped") : typeof publish === "string" ? "skipped" : "draft",
      problems,
      warnings,
      conflicts:
        complete && (value.city === "makkah" || value.city === "madinah")
          ? conflictsOf({
              city: value.city,
              published: value.published as PublishedDistance[],
              ...(located ? { lat: value.lat as number, lon: value.lon as number } : {}),
            })
          : [],
      research: c.notes.startsWith("RESEARCH"),
      missing: [
        value.category === "unconfirmed" && "category",
        !value.area && "area",
        !groups.length && "distance",
        !value.access && "access",
        !value.street && "street",
        value.officialStars === null && "official_stars",
        !located && "lat/lon",
        !image && "photo",
      ].filter((x) => typeof x === "string"),
      ...(PRICE.test(Object.values(c).join("\n")) ? { price: PRICE.exec(Object.values(c).join("\n"))![0] } : {}),
      missingImage: !image,
      missingCoordinates: !located,
      singleSource: sources.size === 1,
    });
  }
  hotels.sort((a, b) => a.city.localeCompare(b.city) || a.slug.localeCompare(b.slug));
  return { hotels, rows };
}

export function formatReport(rows: RowReport[], orphanImages: string[] = []): string {
  const by = (s: RowReport["state"]) => rows.filter((r) => r.state === s);
  const label = (r: RowReport) => `row ${r.row} ${r.name || r.slug || "(no name)"}`;
  const out = [
    "Hotels build",
    "============",
    `Published: ${by("published").length}   Skipped: ${by("skipped").length}   Drafts (publish=FALSE): ${by("draft").length}`,
  ];
  const section = (title: string, items: string[]) => {
    if (items.length) out.push("", `${title} (${items.length})`, ...items.map((i) => `  - ${i}`));
  };
  const detail = (r: RowReport) => `${label(r)}\n${r.problems.map((p) => `      ${p}`).join("\n")}`;
  /** Row numbers only: these lists are long while most rows are drafts. */
  const rowList = (title: string, key: "missingImage" | "missingCoordinates" | "singleSource") => {
    const at = (state: RowReport["state"]) => by(state).flatMap((r) => (r[key] ? [r.row] : []));
    const [live, draft] = [at("published"), at("draft")];
    if (!live.length && !draft.length) return;
    out.push("", `${title} (${live.length + draft.length})`);
    if (live.length) out.push(`  published: rows ${live.join(", ")}`);
    if (draft.length) out.push(`  drafts: rows ${draft.join(", ")}`);
  };
  section("SKIPPED: publish=TRUE but not shown until fixed", by("skipped").map(detail));
  const conflicts = rows.flatMap((r) => r.conflicts.map((c) => `${label(r)}: ${c}`));
  section(
    "Sources disagree (the website shows both): confirm with the hotel",
    conflicts.filter((c) => c.includes(": sources disagree: ")),
  );
  section(
    "Published distance far from our calculation, check these",
    conflicts.filter((c) => !c.includes(": sources disagree: ")),
  );
  section(
    "Warnings",
    rows.filter((r) => r.state === "published").flatMap((r) => r.warnings.map((w) => `${label(r)}: ${w}`)),
  );
  section("Photos on the website for hotels that are not published, delete the folder", orphanImages);
  section(
    "Drafts: what each still needs",
    by("draft")
      .filter((r) => r.problems.length)
      .map(detail),
  );
  section(
    "Drafts ready to publish",
    by("draft")
      .filter((r) => !r.problems.length)
      .map(label),
  );
  rowList("No photo", "missingImage");
  rowList("No coordinates (no calculated distance)", "missingCoordinates");
  rowList("Only one distance source", "singleSource");
  return out.join("\n");
}
