import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";

export const alt = "HUB ENTRE RÍOS — Hacemos que los proyectos sucedan";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  const [light, book] = await Promise.all([
    readFile(path.join(process.cwd(), "src/app/fonts/coolvetica-extralight.ttf")).catch(() => null),
    readFile(path.join(process.cwd(), "src/app/fonts/coolvetica-book.ttf")).catch(() => null),
  ]);
  const fonts = [
    ...(light ? [{ name: "Coolvetica Light", data: light, weight: 200 as const }] : []),
    ...(book ? [{ name: "Coolvetica", data: book, weight: 400 as const }] : []),
  ];

  const dots = Array.from({ length: 22 * 12 }, (_, i) => i);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#1b1b1b", color: "#ededea", position: "relative", fontFamily: "Coolvetica" }}>
        <div style={{ position: "absolute", inset: 0, display: "flex", flexWrap: "wrap", padding: 12 }}>
          {dots.map((i) => (
            <div key={i} style={{ width: 54.5, height: 52, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div style={{ width: 3, height: 3, borderRadius: 3, background: i % 37 === 0 ? "#c5ff3b" : i % 53 === 0 ? "#8a3dff" : "#333" }} />
            </div>
          ))}
        </div>
        <div style={{ position: "absolute", left: 64, top: 0, bottom: 0, width: 1, background: "rgba(255,255,255,.12)" }} />
        <div style={{ position: "absolute", right: 64, top: 0, bottom: 0, width: 1, background: "rgba(255,255,255,.12)" }} />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "72px 96px", width: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30, letterSpacing: 2 }}>
            <div style={{ width: 22, height: 22, borderRadius: 22, background: "#c5ff3b" }} />
            HUB ENTRE RÍOS
          </div>
          <div style={{ display: "flex", flexDirection: "column", fontFamily: "Coolvetica Light", fontSize: 96, lineHeight: 0.95, letterSpacing: -3 }}>
            <span style={{ color: "#7a7a75" }}>No conectamos personas.</span>
            <span>Hacemos que los proyectos sucedan.</span>
          </div>
          <div style={{ display: "flex", fontSize: 24, color: "#a3a39e" }}>Entramado Inteligente de Innovación, Empresas y Desarrollo Productivo</div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
