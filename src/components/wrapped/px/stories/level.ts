import { BORDER, CREAM, LIME, MUTED, PX, TEXT_EDGE, W, clamp, label, outBack, outCubic, tr, type El, type G } from "../core";
import type { StoryDef } from "../story";
import type { View } from "../view";
import { fitLines } from "./helpers-c";
import { hit, riser, text, ticks } from "../sound";
import { rankFromLevel } from "@/lib/xp";

// #26 Git City level, a plain slide: the rank titles roll past like an elevator display while
// "Level N" counts up from where the dev stood on Jan 1; today's title lands lime between the
// rails. Everything sits on one grid: rows every STEP, the rails halfway between rows.

const MAXW = W - 2 * TEXT_EDGE;
const xpOf = (v: View) => v.x?.game?.xp ?? null;

const rect = (g: G, x: number, y: number, w: number, h: number, c: string, a = 1) => {
  if (w <= 0 || h <= 0 || a <= 0) return;
  const S = PX.S;
  g.globalAlpha = Math.min(1, a);
  g.fillStyle = c;
  g.fillRect(Math.round(x * S), Math.round(y * S), Math.round(w * S), Math.round(h * S));
  g.globalAlpha = 1;
};
const fade = (g: G, el: El, a: number) => {
  if (a <= 0) return;
  g.globalAlpha = Math.min(1, a);
  el.real(g);
  g.globalAlpha = 1;
};

const STEP = 52; // row pitch; the lit band between the rails is one row tall
const CY = 372; // centre of the band: halfway between the words' bottom (~140) and the bottom safe line
const ROWS = 3; // titles shown above and below the band
const RAIL_X = 24;
// "Level N" fades in at WORD_IN, the ladder at INTRO; today's title pops over POP_D once it lands.
const WORD_IN = 0.1, INTRO = 0.3, POP_D = 0.35;
// outBack (core.ts) first reaches its end value 5/12 of the way in.
const OVER = 5 / 12;

export const level: StoryDef = {
  id: "level",
  when: (v) => !!xpOf(v),
  make({ v }) {
    const x = xpOf(v)!;
    const steps = x.level - x.levelJan;
    const T0 = 0.6, DUR = Math.min(2.4, 0.32 * Math.max(1, steps));
    const per = steps ? DUR / steps : 0;
    const END = T0 + (steps ? DUR : 0);
    const levelAt = (t: number) => (steps ? Math.min(x.level, x.levelJan + Math.floor(Math.max(0, t - T0) / per)) : x.level);
    const fracAt = (t: number) => (steps ? clamp(((t - T0) % per) / per) : 1);

    // Words: the counting "Level N" and the unit; the title itself is the ladder's lit row.
    const words = new Map<number, El>();
    const wordEl = (n: number) => {
      if (!words.has(n)) words.set(n, label(tr(`Level ${n}`, `Nível ${n}`), 16, LIME, { top: 96, font: "bold" }));
      return words.get(n)!;
    };
    const unit = label(
      steps > 0
        ? tr(steps === 1 ? "up 1 level this year" : `up ${steps} levels this year`, steps === 1 ? "subiu 1 nível esse ano" : `subiu ${steps} níveis esse ano`)
        : tr("your rank in Git City", "seu cargo em Git City"),
      12,
      MUTED,
      { top: 124 },
    );

    const titleOf = (n: number) => rankFromLevel(n).title;
    const small = new Map<string, El>();
    const smallEl = (n: number, k: number) => {
      const key = `${n}:${k}`;
      if (!small.has(key)) small.set(key, label(titleOf(n), 12, MUTED, { cy: CY + k * STEP }));
      return small.get(key)!;
    };
    const big = new Map<number, El>();
    const bigEl = (n: number) => {
      if (!big.has(n)) {
        const f = fitLines(titleOf(n), MAXW - 16, [[32, 1], [24, 1], [16, 1]], "hero");
        big.set(n, label(f.lines.join(" "), f.size, n === x.level ? LIME : CREAM, { cy: CY, font: "hero" }));
      }
      return big.get(n)!;
    };
    const AT = END + 0.3;
    const UNIT_AT = AT + 0.4;
    const LAND = END + POP_D * OVER;
    return {
      end: AT + 1.4,
      // "Level N" lands, a tick per level as the ladder rolls (tension while it climbs), today's title
      // pops in with a hit, then the line under it.
      cues: [
        text(WORD_IN, 2, 0.8),
        ...(steps ? ticks(T0, END, levelAt, 0.5) : []),
        ...(END - T0 >= 0.6 ? [riser(LAND, LAND - T0, 0.6)] : []),
        hit(LAND, "lock"),
        text(UNIT_AT, 4, 0.6),
      ],
      draw(g, t) {
        const S = PX.S;
        const n = levelAt(t);
        const slide = steps && t < END ? outCubic(fracAt(t)) : 1;
        const off = (1 - slide) * STEP; // rows ride down one step per level, then settle on the grid
        const landed = n === x.level && t >= END;
        // Rails, halfway between the band and the next rows.
        const rail = landed ? clamp((t - END - 0.2) / 0.3) : 0;
        for (const y of [CY - STEP / 2 - 1, CY + STEP / 2 - 1]) {
          rect(g, RAIL_X, y, W - 2 * RAIL_X, 2, BORDER);
          rect(g, RAIL_X, y, W - 2 * RAIL_X, 2, LIME, rail);
        }
        // Titles above (higher levels, still ahead) and below (passed), dimmer away from the band.
        const intro = clamp((t - INTRO) / 0.4);
        for (let k = -ROWS - 1; k <= ROWS; k++) {
          if (k === 0) continue;
          const lvl = n - k;
          if (lvl < 1 || lvl > 25) continue;
          const y = k * STEP - off;
          if (Math.abs(y) < STEP * 0.8 || Math.abs(y) > STEP * (ROWS + 0.5)) continue;
          if (CY + y > 504) continue; // keep clear of the share/next buttons (y 544+)
          const a = (k < 0 ? 0.4 : 0.8) * (1 - Math.abs(y) / (STEP * (ROWS + 1))) * intro;
          g.save();
          g.translate(0, -off * S);
          fade(g, smallEl(lvl, k), a);
          g.restore();
        }
        // The lit title stays centred in the band; it pops when today's lands.
        const el = bigEl(n);
        const k = landed ? clamp((t - END) / POP_D) : 1;
        const s = landed ? 0.85 + 0.15 * outBack(k) : 1, cy = el.box.y + el.box.h / 2;
        g.save();
        g.translate((W / 2) * S, cy);
        g.scale(s, s);
        g.translate((-W / 2) * S, -cy);
        fade(g, el, intro);
        g.restore();
        fade(g, wordEl(n), clamp((t - WORD_IN) / 0.3));
        fade(g, unit, clamp((t - UNIT_AT) / 0.3));
      },
    };
  },
};
