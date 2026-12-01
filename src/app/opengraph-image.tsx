import { ImageResponse } from "next/og";

export const alt = "Infinite Journey PNR Converter: turn GDS bookings into clear itineraries";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Share image for every page (static, generated at build time). */
export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#0b1f3a",
        color: "#ffffff",
        padding: 72,
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <svg width="96" height="52" viewBox="10 12 44 24">
          <path
            d="M14 24c0-5 4-9 9-9 7 0 11 18 18 18 5 0 9-4 9-9s-4-9-9-9c-7 0-11 18-18 18-5 0-9-4-9-9z"
            stroke="#60a5fa"
            strokeWidth="4"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
        <div style={{ fontSize: 40, fontWeight: 700 }}>Infinite Journey</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05 }}>PNR Converter</div>
        <div style={{ fontSize: 34, color: "#bfdbfe", lineHeight: 1.3 }}>
          Amadeus, Sabre, Galileo and Worldspan bookings to a clear itinerary. Free, and it runs in your browser.
        </div>
      </div>
      <div style={{ display: "flex", gap: 16, fontSize: 26, color: "#ffffff" }}>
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
