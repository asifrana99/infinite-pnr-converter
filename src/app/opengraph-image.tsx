import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Infinite Journey PNR Converter: turn GDS bookings into clear itineraries";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Share image for every page (static, generated at build time). */
export default function OpengraphImage() {
  const logo = `data:image/png;base64,${readFileSync(join(process.cwd(), "public/brand/infinite-journey-logo-white.png")).toString("base64")}`;
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "linear-gradient(135deg, #0b1f3a 0%, #0f2a52 55%, #0b1f3a 100%)",
        color: "#ffffff",
        padding: 64,
        fontFamily: "sans-serif",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- rendered by ImageResponse, not the browser */}
      <img src={logo} alt="" width={264} height={157} />
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ fontSize: 72, fontWeight: 700, lineHeight: 1.05 }}>PNR Converter</div>
        <div style={{ fontSize: 32, color: "#bfdbfe", lineHeight: 1.3 }}>
          Amadeus, Sabre, Galileo and Worldspan bookings to a clear itinerary. Free, and it runs in your browser.
        </div>
      </div>
      <div style={{ display: "flex", gap: 16, fontSize: 26 }}>
        <span>PDF</span>
        <span style={{ color: "#60a5fa" }}>·</span>
        <span>WhatsApp</span>
        <span style={{ color: "#60a5fa" }}>·</span>
        <span>Airline and airport codes</span>
      </div>
    </div>,
    size,
  );
}
