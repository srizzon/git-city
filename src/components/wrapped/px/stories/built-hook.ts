import { TOP, BORDER, CREAM, LIME, PX, RAISED, TEXT_EDGE, W, clamp, label, outBack, tr, type El, type G } from "../core";
import { ambient } from "../scene";
import type { StoryDef } from "../story";
import type { View } from "../view";
import { fitLines } from "./helpers-c";
import { pops, tease, text } from "../sound";

// #7 The Built chapter's hook (copy C, picked 2026-12-02): "Side projects: started. / Finished? Let's
// check." No number in the words (COPY.md rule 1). Under them, one closed folder per repo started
// this year, still dark.

const MAXW = W - 2 * TEXT_EDGE;
const fade = (g: G, el: El, a: number) => {
  if (a <= 0) return;
  g.globalAlpha = Math.min(1, a);
  el.real(g);
  g.globalAlpha = 1;
};
const rect = (g: G, x: number, y: number, w: number, h: number, c: string) => {
  const S = PX.S;
  g.fillStyle = c;
  g.fillRect(x * S, y * S, w * S, h * S);
};

/** The words, laid out above a block of height `below` (0 for none), the group centred. */
function words(below: number) {
  const hl = fitLines(tr("Side projects: started.", "Side projects: começados."), MAXW, [[24, 2], [20, 3], [16, 3]], "bold");
  const sl = fitLines(tr("Finished? Let's check.", "Terminados? Vamos ver."), MAXW, [[16, 2], [12, 3]]);
  const headH = hl.lines.length * hl.size + (hl.lines.length - 1) * 8;
  const subH = sl.lines.length * sl.size + (sl.lines.length - 1) * 10;
  const top = TOP; // the page's first line, under the header (core TOP)
  const heads = hl.lines.map((l, i) => label(l, hl.size, LIME, { top: top + i * (hl.size + 8), font: "bold" }));
  const subTop = top + headH + 16;
  const subs = sl.lines.map((l, i) => label(l, sl.size, CREAM, { top: subTop + i * (sl.size + 10) }));
  return { heads, subs, belowTop: subTop + subH + 40 };
}

const H0 = 0.15, B0 = 0.6, S0 = 1.5, FSTEP = 0.07;

export const FW = 34, FH = 26;
export type Folder = { x: number; y: number };

/** A closed pixel folder at (x, y): tab, then the body. `fill` and `edge` light it up. */
export function drawFolder(g: G, x: number, y: number, fill = RAISED, edge = BORDER) {
  rect(g, x, y, 14, 5, edge);
  rect(g, x, y + 4, FW, FH - 4, fill);
  rect(g, x, y + 4, FW, 2, edge);
  rect(g, x, y + FH - 2, FW, 2, edge);
  rect(g, x, y + 4, 2, FH - 4, edge);
  rect(g, x + FW - 2, y + 4, 2, FH - 4, edge);
}

/** The hook's layout for this dev: the words, and one folder per repo born (up to 12), 6 to a row. */
export function builtScene(v: View) {
  const n = Math.min(12, v.x?.born.length ?? 0);
  const GX = 12, GY = 14, PER = 6;
  const rows = Math.ceil(n / PER);
  const blockH = rows ? rows * FH + (rows - 1) * GY : 0;
  const w = words(blockH);
  const items: Folder[] = Array.from({ length: n }, (_, i) => {
    const r = Math.floor(i / PER), inRow = Math.min(PER, n - r * PER);
    const rowW = inRow * FW + (inRow - 1) * GX;
    return { x: Math.round((W - rowW) / 2) + (i % PER) * (FW + GX), y: w.belowTop + r * (FH + GY) };
  });
  return { ...w, items, blockH };
}

export const builtHook: StoryDef = {
  id: "built-hook",
  when: (v) => (v.x?.born.length ?? 0) >= 2,
  make({ v }) {
    const s = builtScene(v);
    const amb = ambient(71);
    return {
      end: S0 + 0.6,
      // A swell left hanging, the headline, a pop per folder dropping in, then the doubt.
      cues: [tease(0.05, S0 + 0.6), text(H0, 2), ...pops(s.items.map((_, i) => B0 + i * FSTEP), 0.55), text(S0, 4, 0.8)],
      draw(g, t) {
        amb(g, t, -8);
        s.heads.forEach((e) => fade(g, e, (t - H0) / 0.3));
        s.subs.forEach((e) => fade(g, e, (t - S0) / 0.3));
        s.items.forEach((f, i) => {
          const k = clamp((t - B0 - i * FSTEP) / 0.3);
          if (k <= 0) return;
          g.globalAlpha = Math.min(1, k * 2);
          drawFolder(g, f.x, f.y + (1 - outBack(k)) * -14);
          g.globalAlpha = 1;
        });
      },
    };
  },
};
