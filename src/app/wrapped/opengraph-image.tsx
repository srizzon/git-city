import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { OG } from "@/lib/og/devHero";
import { WRAPPED_YEAR } from "@/lib/wrapped-shared";

export const alt = `Git City Wrapped ${WRAPPED_YEAR}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The landing's share image, built once at deploy so a link preview never waits on a render:
// the name on the left, the Wrapped's lime contribution graph on the right. No words to
// translate beyond the name, so one image serves both languages.

const LV = ["#1e1e24", "#3d4a14", "#6b8418", "#a3c22e", OG.accent];
const COLS = 9;
const ROWS = 7;
const CELL = 44;
const GAP = 8;

// A fixed graph, busier towards the end of the year, like the home banner's.
const LEVELS = Array.from({ length: COLS * ROWS }, (_, i) => {
  const col = Math.floor(i / ROWS);
  const h = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  const r = h - Math.floor(h);
  const busy = 0.3 + (col / COLS) * 0.6;
  return r > busy + 0.15 ? 0 : r > busy ? 1 : r > busy * 0.6 ? 2 : r > busy * 0.3 ? 3 : 4;
});

export default async function Image() {
  const font = await readFile(join(process.cwd(), "public/fonts/Silkscreen-Regular.ttf"));
  const line = { fontSize: 84, lineHeight: 1.1 };
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 72px", backgroundColor: OG.bg, fontFamily: "Silkscreen" }}>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <span style={{ ...line, color: OG.cream }}>GIT CITY</span>
        <span style={{ ...line, color: OG.accent }}>WRAPPED</span>
        <span style={{ ...line, color: OG.cream }}>{WRAPPED_YEAR}</span>
      </div>
      <div style={{ display: "flex", gap: GAP }}>
        {Array.from({ length: COLS }, (_, c) => (
          <div key={c} style={{ display: "flex", flexDirection: "column", gap: GAP }}>
            {Array.from({ length: ROWS }, (_, r) => (
              <div key={r} style={{ width: CELL, height: CELL, backgroundColor: LV[LEVELS[c * ROWS + r]] }} />
            ))}
          </div>
        ))}
      </div>
    </div>,
    { ...size, fonts: [{ name: "Silkscreen", data: font, style: "normal" }] },
  );
}
