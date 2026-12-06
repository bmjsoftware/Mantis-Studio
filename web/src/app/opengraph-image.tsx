import { ImageResponse } from "next/og";

// The preview card shown when a MANTIS link is shared on X, Bluesky, Mastodon, Discord, iMessage…
export const alt = "MANTIS Studio: write your novel without losing the thread";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "linear-gradient(135deg, #07110b 0%, #0c1a12 55%, #123020 100%)",
          color: "#e9f5ec",
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 30, letterSpacing: 8, fontFamily: "sans-serif", fontWeight: 700 }}>
          <div style={{ width: 54, height: 54, borderRadius: 14, background: "#4ade80", display: "flex" }} />
          MANTIS <span style={{ fontWeight: 400, letterSpacing: 2, opacity: 0.7, fontSize: 24 }}>Studio</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ fontSize: 76, lineHeight: 1.05, fontWeight: 700 }}>Write your novel</div>
          <div style={{ fontSize: 76, lineHeight: 1.05, fontWeight: 700, color: "#4ade80" }}>without losing the thread.</div>
        </div>
        <div style={{ fontSize: 28, opacity: 0.8, fontFamily: "sans-serif" }}>Outline, chapters and a World Bible that keeps itself up to date. Free to start.</div>
      </div>
    ),
    size,
  );
}
