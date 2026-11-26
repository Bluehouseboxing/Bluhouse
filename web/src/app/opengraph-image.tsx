import { ImageResponse } from "next/og";

export const alt = "Blue House Boxing · Club premium de boxeo en Engativá, Bogotá";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "linear-gradient(135deg,#04061a 0%,#0e1264 60%,#0053cc 100%)",
          color: "white",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30, letterSpacing: 8, color: "#019eff" }}>
          DREAM · TRAIN · FIGHT
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 108, fontWeight: 800, lineHeight: 1, textTransform: "uppercase" }}>Blue House</div>
          <div style={{ fontSize: 108, fontWeight: 800, lineHeight: 1, textTransform: "uppercase", color: "#019eff" }}>Boxing</div>
          <div style={{ marginTop: 28, fontSize: 36, color: "#cfe2ff" }}>Club premium de boxeo · Engativá, Bogotá</div>
        </div>
      </div>
    ),
    size,
  );
}
