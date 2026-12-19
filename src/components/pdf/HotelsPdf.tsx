import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { DEFAULT_AGENCY, type AgencyProfile } from "@/lib/agency/profile";
import {
  accessText,
  askDistance,
  calculatedText,
  categoryLabel,
  CITY,
  distancesOf,
  locationText,
  shuttleText,
  STARS_DIFFER,
} from "@/lib/hotels/labels";
import { agencyContact, SHARE_DISCLAIMER } from "@/lib/hotels/share";
import type { HotelCity, PublicHotel } from "@/types/hotel";
import { InfinityMark, s } from "./ItineraryPdf";

const h = StyleSheet.create({
  card: { ...s.seg, flexDirection: "row", gap: 12, marginTop: 10 },
  photoBox: { width: 136, flexShrink: 0 },
  photo: { width: 136, height: 85, borderRadius: 5, objectFit: "cover" },
  noPhoto: {
    width: 136,
    height: 85,
    borderRadius: 5,
    backgroundColor: "#0b1f3a",
    alignItems: "center",
    justifyContent: "center",
  },
  noPhotoText: { color: "#bfdbfe", fontSize: 8 },
  credit: { fontSize: 6.5, color: "#64748b", marginTop: 2 },
  text: { flexGrow: 1, flexShrink: 1, flexBasis: 0 },
  name: { fontSize: 12, fontWeight: 600, color: "#0b1f3a" },
  category: { fontSize: 9, fontWeight: 600, color: "#1d4ed8", marginTop: 1 },
  distance: { fontSize: 10.5, fontWeight: 600, color: "#0b1f3a", marginTop: 4 },
});

export interface HotelsPdfProps {
  city: HotelCity;
  hotels: PublicHotel[];
  agency: AgencyProfile;
  preparedOn?: string;
  brandLogoSrc?: string;
  /** Hotel slug -> JPEG or PNG data URL (react-pdf cannot read WebP). Missing hotels get the placeholder. */
  photos?: Readonly<Record<string, string>>;
}

export function HotelsPdf({ city, hotels, agency, preparedOn, brandLogoSrc, photos }: HotelsPdfProps) {
  const name = agency.name.trim();
  const contact = agencyContact(agency).join(" · ");
  const isDefaultBrand = name === DEFAULT_AGENCY.name;
  const showBrandLogo = !agency.logoDataUrl && isDefaultBrand && !!brandLogoSrc;
  const title = `Hotel options – ${CITY[city].name}`;
  return (
    <Document title={title} author={name || undefined} creator="Infinite Journey" producer="Infinite Journey">
      <Page size="A4" style={s.page}>
        <Text
          style={s.running}
          fixed
          render={({ pageNumber }) => (pageNumber > 1 ? [name, title].filter(Boolean).join(" · ") : "")}
        />
        {/* No s.body: react-pdf turns its lineHeight into one fixed height, too loose for small text. */}
        <View>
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
                {name && !showBrandLogo && <Text style={s.agencyName}>{name}</Text>}
                {contact && <Text style={s.headerSub}>{contact}</Text>}
              </View>
            </View>
            <View style={s.headerRight}>
              <Text style={s.title}>HOTEL OPTIONS</Text>
              <Text style={s.headerSub}>{CITY[city].name}</Text>
              {preparedOn && <Text style={s.headerSub}>Prepared {preparedOn}</Text>}
            </View>
          </View>
          {hotels.map((x) => {
            const calculated = calculatedText(x);
            const shuttle = shuttleText(x);
            const access = accessText(x);
            const photo = photos?.[x.slug];
            return (
              // wrap={false}: a hotel is never split across pages.
              <View key={x.slug} style={h.card} wrap={false}>
                <View style={h.photoBox}>
                  {photo && x.image ? (
                    <>
                      {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf <Image> is a PDF primitive with no alt attribute */}
                      <Image src={photo} style={h.photo} />
                      <Text style={h.credit}>
                        Photo: {x.image.credit} ({x.image.licence})
                      </Text>
                    </>
                  ) : (
                    <View style={h.noPhoto}>
                      <Text style={h.noPhotoText}>Photo not available</Text>
                    </View>
                  )}
                </View>
                <View style={h.text}>
                  <Text style={h.name}>{x.name}</Text>
                  <Text style={h.category}>
                    {categoryLabel(x.category)}
                    {x.officialStars === null ? "" : ` · ${x.officialStars}★`}
                  </Text>
                  {x.starsDiffer && <Text style={s.meta}>{STARS_DIFFER}</Text>}
                  <Text>{locationText(x)}</Text>
                  {access && <Text>{access}</Text>}
                  {distancesOf(x).map((d, i) => (
                    <View key={i}>
                      <Text style={h.distance}>{d.text}</Text>
                      <Text style={s.meta}>{d.credit}</Text>
                    </View>
                  ))}
                  {!x.published.length && <Text style={h.distance}>{askDistance(name)}</Text>}
                  {calculated && <Text style={s.meta}>{calculated}</Text>}
                  {x.nearestGate && <Text>Nearest gate: {x.nearestGate}</Text>}
                  {shuttle && <Text>Shuttle: {shuttle}</Text>}
                </View>
              </View>
            );
          })}
        </View>
        <View style={s.footer} fixed>
          <Text style={s.footerText}>{[name, contact].filter(Boolean).join(" · ") || " "}</Text>
          <View style={s.footerRow}>
            <Text style={s.disclaimer}>{SHARE_DISCLAIMER}</Text>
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
