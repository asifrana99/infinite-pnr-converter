import { Document, Image, Page, Path, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";
import type { Itinerary, ItinerarySegment } from "@/types/itinerary";
import type { DisplayOptions } from "@/lib/display/options";
import type { AgencyProfile } from "@/lib/agency/profile";
import { DEFAULT_AGENCY, displayWebsite } from "@/lib/agency/profile";
import type { StatusFamily } from "@/lib/pnr/statuses";
import { groupJourneys } from "@/lib/format/journeys";
import { connectionText, segmentParts, STATUS_FAMILY_LABEL } from "@/lib/format/segmentParts";
import { passengerDisplayName } from "@/lib/format/passengers";
import { showCounts, ticketLabels, travellerCounts } from "@/lib/format/tickets";
import { DISCLAIMER } from "@/lib/format/itineraryText";
import { PDF_FONT } from "@/lib/pdf/fonts";

const NAVY = "#0b1f3a",
  BLUE = "#1d4ed8",
  TEXT = "#1e293b",
  MUTED = "#64748b",
  BORDER = "#e5e7eb",
  ORANGE = "#9a3412";

const STATUS_COLOR: Record<StatusFamily, { bg: string; fg: string }> = {
  confirmed: { bg: "#ecfdf5", fg: "#065f46" },
  reconfirmed: { bg: "#ecfdf5", fg: "#065f46" },
  waitlisted: { bg: "#fff7ed", fg: "#9a3412" },
  cancelled: { bg: "#fef2f2", fg: "#991b1b" },
  passive: { bg: "#f1f5f9", fg: "#334155" },
  unknown: { bg: "#f1f5f9", fg: "#334155" },
};

/** Page, header and footer styles are shared with HotelsPdf. */
export const s = StyleSheet.create({
  page: { paddingTop: 32, paddingBottom: 64, paddingHorizontal: 36, fontFamily: PDF_FONT, fontSize: 9.5, color: TEXT },
  // lineHeight lives on the body wrapper, not the Page: on the Page it makes react-pdf drop fixed render() texts.
  body: { lineHeight: 1.35 },
  running: { position: "absolute", top: 14, left: 36, right: 36, fontSize: 8, color: MUTED },
  header: {
    backgroundColor: NAVY,
    borderRadius: 8,
    padding: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    color: "#ffffff",
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 10, maxWidth: "65%" },
  agencyName: { fontSize: 14, fontWeight: 600 },
  headerSub: { fontSize: 9, color: "#bfdbfe", marginTop: 2 },
  headerRight: { alignItems: "flex-end", justifyContent: "center" },
  title: { fontSize: 11, fontWeight: 600, letterSpacing: 1 },
  brandLogo: { height: 46, width: 77, objectFit: "contain" },
  logoImg: { height: 32, maxWidth: 90, objectFit: "contain", backgroundColor: "#ffffff", borderRadius: 4, padding: 2 },
  section: { marginTop: 14 },
  label: { fontSize: 8, color: MUTED, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 3 },
  pax: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
  paxItem: { width: "49%", fontSize: 9.5 },
  group: { marginTop: 14, fontSize: 9, fontWeight: 600, color: BLUE, textTransform: "uppercase", letterSpacing: 0.8 },
  seg: { marginTop: 6, borderWidth: 1, borderColor: BORDER, borderRadius: 8, padding: 10 },
  segTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  // Takes the remaining width and wraps, so long airline names never push the status pill off the page.
  segTitle: { flexGrow: 1, flexShrink: 1, flexBasis: 0 },
  // Box + separate text: a fixed-size Text clips its own content in react-pdf.
  badge: {
    width: 26,
    height: 26,
    borderRadius: 5,
    backgroundColor: NAVY,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { color: "#ffffff", fontSize: 8, fontWeight: 600, lineHeight: 1 },
  airlineLogo: { width: 26, height: 26, borderRadius: 5, objectFit: "contain" },
  flight: { fontSize: 10.5, fontWeight: 600, color: NAVY },
  meta: { fontSize: 8.5, color: MUTED },
  status: { flexShrink: 0, alignSelf: "center", paddingVertical: 3, paddingHorizontal: 7, borderRadius: 8 },
  statusText: { fontSize: 8, fontWeight: 600, lineHeight: 1 },
  route: { flexDirection: "row", marginTop: 8, alignItems: "flex-start" },
  end: { width: "40%" },
  city: { fontSize: 9.5, fontWeight: 600 },
  time: { fontSize: 13, fontWeight: 600, color: NAVY },
  middle: { width: "20%", alignItems: "center", paddingTop: 8 },
  arrow: { fontSize: 12, color: BLUE },
  extras: { marginTop: 6, fontSize: 8.5, color: MUTED },
  warn: { marginTop: 4, fontSize: 8.5, color: ORANGE },
  conn: {
    marginTop: 5,
    marginLeft: 12,
    paddingLeft: 8,
    borderLeftWidth: 1.5,
    borderLeftColor: "#cbd5e1",
    fontSize: 8.5,
    color: MUTED,
  },
  connWarn: {
    marginTop: 5,
    marginLeft: 12,
    paddingLeft: 8,
    borderLeftWidth: 1.5,
    borderLeftColor: "#fdba74",
    fontSize: 8.5,
    color: ORANGE,
  },
  note: { marginTop: 14, padding: 10, borderRadius: 6, backgroundColor: "#eff6ff", fontSize: 9.5 },
  footer: {
    position: "absolute",
    bottom: 20,
    left: 36,
    right: 36,
    borderTopWidth: 1,
    borderTopColor: BORDER,
    paddingTop: 6,
  },
  footerText: { fontSize: 8, color: TEXT, paddingRight: 70 },
  disclaimer: { fontSize: 7.5, color: MUTED, flexGrow: 1, flexShrink: 1, flexBasis: 0, paddingRight: 8 },
  footerRow: { flexDirection: "row", marginTop: 2 },
  credit: { fontSize: 7.5, color: MUTED, flexShrink: 0 },
  pageNumber: {
    position: "absolute",
    bottom: 33,
    right: 36,
    width: 90,
    textAlign: "right",
    fontSize: 8,
    color: TEXT,
  },
  // NOTE: no lineHeight on fixed render() texts (or on the Page, which they inherit from):
  // react-pdf 4 then drops them from the output. Body line height is set on `body` instead.
});

/** Fallback infinity mark (vector) when the logo file is unavailable. */
export function InfinityMark() {
  return (
    <Svg width={36} height={22} viewBox="10 12 44 24">
      <Path
        d="M14 24c0-5 4-9 9-9 7 0 11 18 18 18 5 0 9-4 9-9s-4-9-9-9c-7 0-11 18-18 18-5 0-9-4-9-9z"
        stroke="#ffffff"
        strokeWidth={3.5}
        fill="none"
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** Logo of the marketing carrier (the airline on the ticket); "operated by" stays text. */
function SegmentBlock({ seg, o, logoSrc }: { seg: ItinerarySegment; o: DisplayOptions; logoSrc?: string }) {
  const p = segmentParts(seg, o);
  const st = STATUS_COLOR[seg.statusFamily];
  const meta = [p.date, p.cabin].filter(Boolean).join(" · ");
  return (
    // wrap={false}: a flight is never split across pages.
    <View style={s.seg} wrap={false}>
      <View style={s.segTop}>
        {o.airlineLogo &&
          (logoSrc ? (
            // eslint-disable-next-line jsx-a11y/alt-text -- react-pdf <Image> is a PDF primitive with no alt attribute
            <Image src={logoSrc} style={s.airlineLogo} />
          ) : (
            <View style={s.badge}>
              <Text style={s.badgeText}>{seg.airlineCode}</Text>
            </View>
          ))}
        <View style={s.segTitle}>
          <Text style={s.flight}>{p.airlineFlight}</Text>
          <Text style={s.meta}>{meta}</Text>
        </View>
        {o.status && (
          <View style={[s.status, { backgroundColor: st.bg }]}>
            <Text style={[s.statusText, { color: st.fg }]}>
              {STATUS_FAMILY_LABEL[seg.statusFamily]} {seg.status}
            </Text>
          </View>
        )}
      </View>
      <View style={s.route}>
        <View style={s.end}>
          <Text style={s.city}>{p.from}</Text>
          <Text style={s.time}>{p.dep}</Text>
          <Text style={s.meta}>{p.date}</Text>
        </View>
        <View style={s.middle}>
          <Text style={s.arrow}>→</Text>
          {p.duration && <Text style={s.meta}>{p.duration}</Text>}
        </View>
        <View style={[s.end, { alignItems: "flex-end" }]}>
          <Text style={s.city}>{p.to}</Text>
          <Text style={s.time}>
            {p.arr}
            {p.plus ? ` ${p.plus}` : ""}
          </Text>
          <Text style={s.meta}>{p.arrDate ?? p.date}</Text>
        </View>
      </View>
      {p.extras.length > 0 && <Text style={s.extras}>{p.extras.join(" · ")}</Text>}
      {seg.arrivalDateUncertain && (
        <Text style={s.warn}>Arrival date assumed: the PNR does not print it. Please verify with the airline.</Text>
      )}
      {(!seg.originAirport || !seg.destinationAirport) && (
        <Text style={s.warn}>
          An airport code is not in our database; times are as printed and duration is not calculated.
        </Text>
      )}
    </View>
  );
}

export interface ItineraryPdfProps {
  itinerary: Itinerary;
  options: DisplayOptions;
  agency: AgencyProfile;
  /** "1 Dec 2026"; passed in so output is deterministic. */
  preparedOn?: string;
  /** URL (browser) or file path (Node) of the white Infinite Journey logo, used for the default brand. */
  brandLogoSrc?: string;
  /** Airline code -> image source (data URL or local file). Missing codes get the text badge. */
  airlineLogos?: Readonly<Record<string, string>>;
}

export function ItineraryPdf({
  itinerary: it,
  options: o,
  agency,
  preparedOn,
  brandLogoSrc,
  airlineLogos,
}: ItineraryPdfProps) {
  const groups = groupJourneys(it);
  const names = it.passengerDetails.map((p) => passengerDisplayName(p, { mask: o.maskNames }));
  const tickets = ticketLabels(it, o);
  const website = agency.website.trim() ? displayWebsite(agency.website.trim()) : "";
  const contact = [agency.phone.trim(), website].filter(Boolean).join(" · ");
  const isDefaultBrand = agency.name.trim() === DEFAULT_AGENCY.name;
  // The Infinite Journey logo already contains the name, so the name text is not repeated next to it.
  const showBrandLogo = !agency.logoDataUrl && isDefaultBrand && !!brandLogoSrc;
  const warnings = it.connections
    .filter((c) => !groups.some((g) => g.segmentIndexes.includes(c.fromIndex) && g.segmentIndexes.includes(c.toIndex)))
    .map((c) => (c.kind !== "stopover" ? connectionText(c, it, o) : null))
    .filter((t) => t?.tone === "warning");
  const running = [agency.name.trim(), "Flight itinerary", it.recordLocator].filter(Boolean).join(" · ");

  return (
    <Document
      title={`Flight itinerary${it.recordLocator ? ` ${it.recordLocator}` : ""}`}
      author={agency.name.trim() || undefined}
      creator="Infinite Journey PNR Converter"
      producer="Infinite Journey PNR Converter"
    >
      <Page size="A4" style={s.page}>
        <Text style={s.running} fixed render={({ pageNumber }) => (pageNumber > 1 ? running : "")} />

        <View style={s.body}>
          <View style={s.header}>
            <View style={s.headerLeft}>
              {agency.logoDataUrl ? (
                // eslint-disable-next-line jsx-a11y/alt-text -- react-pdf <Image> is a PDF primitive with no alt attribute
                <Image src={agency.logoDataUrl} style={s.logoImg} />
              ) : showBrandLogo ? (
                // eslint-disable-next-line jsx-a11y/alt-text -- react-pdf <Image> is a PDF primitive with no alt attribute
                <Image src={brandLogoSrc!} style={s.brandLogo} />
              ) : isDefaultBrand ? (
                <InfinityMark />
              ) : null}
              <View>
                {agency.name.trim() && !showBrandLogo && <Text style={s.agencyName}>{agency.name.trim()}</Text>}
                {contact && <Text style={s.headerSub}>{contact}</Text>}
              </View>
            </View>
            <View style={s.headerRight}>
              <Text style={s.title}>FLIGHT ITINERARY</Text>
              {it.recordLocator && <Text style={s.headerSub}>Booking reference {it.recordLocator}</Text>}
              {preparedOn && <Text style={s.headerSub}>Prepared {preparedOn}</Text>}
            </View>
          </View>

          {names.length > 0 && (
            <View style={s.section}>
              <Text style={s.label}>
                {names.length > 1 ? `Passengers (${names.length})` : "Passenger"}
                {showCounts(it.passengerDetails) ? ` · ${travellerCounts(it.passengerDetails)}` : ""}
              </Text>
              <View style={s.pax}>
                {names.map((n, i) => (
                  <Text key={i} style={s.paxItem}>
                    {n}
                  </Text>
                ))}
              </View>
            </View>
          )}
          {tickets.length > 0 && (
            <View style={s.section}>
              <Text style={s.label}>{tickets.length > 1 ? "E-tickets" : "E-ticket"}</Text>
              {tickets.map((t, i) => (
                <Text key={i}>{t}</Text>
              ))}
            </View>
          )}

          {groups.map((g, gi) => (
            <View key={gi}>
              {g.segmentIndexes.map((i, k) => {
                const c = k ? it.connections.find((x) => x.toIndex === i) : undefined;
                const t = c ? connectionText(c, it, o) : null;
                // Journey label and connection line stay on the same page as the flight they introduce.
                return (
                  <View key={i} wrap={false}>
                    {k === 0 && g.label && <Text style={s.group}>{g.label}</Text>}
                    {t && <Text style={t.tone === "warning" ? s.connWarn : s.conn}>{t.text}</Text>}
                    <SegmentBlock seg={it.segments[i]} o={o} logoSrc={airlineLogos?.[it.segments[i].airlineCode]} />
                  </View>
                );
              })}
            </View>
          ))}

          {warnings.map((t, i) => (
            <Text key={i} style={s.connWarn}>
              {t!.text}
            </Text>
          ))}

          {agency.note.trim() && (
            <View style={s.note} wrap={false}>
              <Text>
                <Text style={{ fontWeight: 600, color: NAVY }}>Note: </Text>
                {agency.note.trim()}
              </Text>
            </View>
          )}
        </View>

        <View style={s.footer} fixed>
          <Text style={s.footerText}>{[agency.name.trim(), contact].filter(Boolean).join(" · ") || " "}</Text>
          <View style={s.footerRow}>
            <Text style={s.disclaimer}>{DISCLAIMER}</Text>
            <Text style={s.credit}>Developed by ASIF RANA · masif.tech</Text>
          </View>
        </View>
        <Text
          style={s.pageNumber}
          fixed
          render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
        />
      </Page>
    </Document>
  );
}
