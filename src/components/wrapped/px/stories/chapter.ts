import { H, LV, MUTED, PX, W, clamp, fadeText, label, outCubic, ramp, rnd, setSeed, sq, tr } from "../core";
import type { StoryDef } from "../story";
import { fitLabel } from "./helpers-a";

// A chapter screen between acts: the dev's own contribution squares rain down and pile up from
// the bottom in the chapter's colour, then the chapter's number and name land on top.

export const CHAPTER_COLORS = ["#c8e64a", "#5ec8f0", "#f27ab8", "#f59a3c", "#e8dcc8"];

export function chapter(n: number, en: string, pt: string): StoryDef {
  return {
    id: `chapter-${n}`,
    chapter: true,
    make({ v }) {
      const acc = CHAPTER_COLORS[(n - 1) % CHAPTER_COLORS.length];
      const shades = ramp(acc);
      const num = label(tr(`Chapter ${n}`, `Capítulo ${n}`), 16, MUTED, { cy: 270 });
      const name = fitLabel(tr(en, pt), [40, 32, 24, 16], acc, { top: num.bottom + 18 });
      // One square per day of the dev's year, falling into a pile across the bottom third.
      setSeed(100 + n);
      const C = 10, cols = Math.floor(W / C), rowsMax = 20;
      const levels = v.levels.length ? v.levels : [1, 2, 3];
      const heights = new Array(cols).fill(0);
      const drops = levels.slice(0, cols * rowsMax).map((lv, i) => {
        let c = Math.floor(rnd() * cols);
        // Fill the lowest column near the pick, so the pile stays even.
        for (let d = 1; d < 4; d++) if (heights[(c + d) % cols] < heights[c]) c = (c + d) % cols;
        const row = heights[c]++;
        return { x: c * C, y: H - (row + 1) * C, lv: Math.max(1, Math.min(4, lv)), at: 0.05 + (i / (cols * rowsMax)) * 1.1 + rnd() * 0.15 };
      });
      return {
        draw(g, t) {
          const S = PX.S;
          for (const d of drops) {
            const k = outCubic(clamp((t - d.at) / 0.35));
            if (k <= 0) continue;
            sq(g, d.x * S, (d.y - (1 - k) * 260) * S, (C - 1) * S, shades[d.lv] ?? LV[d.lv], k);
          }
          fadeText(g, num, t, 0.6);
          fadeText(g, name, t, 0.85, 0.35);
        },
      };
    },
  };
}

