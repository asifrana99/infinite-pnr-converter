import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const SHARE_SIZE = { width: 1200, height: 630 };

/** The branded picture shown when a page is shared (static, generated at build time). */
export function shareImage({ title, text, tags }: { title: string; text: string; tags: [string, string, string] }) {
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
        <div style={{ fontSize: 72, fontWeight: 700, lineHeight: 1.05 }}>{title}</div>
        <div style={{ fontSize: 32, color: "#bfdbfe", lineHeight: 1.3 }}>{text}</div>
      </div>
      <div style={{ display: "flex", gap: 16, fontSize: 26 }}>
        <span>{tags[0]}</span>
        <span style={{ color: "#60a5fa" }}>·</span>
        <span>{tags[1]}</span>
        <span style={{ color: "#60a5fa" }}>·</span>
        <span>{tags[2]}</span>
      </div>
    </div>,
    SHARE_SIZE,
  );
}
