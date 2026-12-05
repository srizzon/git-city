import { BG, BORDER, CREAM, LIME, LV, MUTED, PX, TEXT_EDGE, W, clamp, fitSize, fmt, label, outBack, outCubic, place, textEl, tr, wpx, type El, type G } from "../core";
import { text } from "../sound";
import type { Cue } from "../../music";
import type { StoryDef } from "../story";
import { dayLabel, type View } from "../view";

// #17 streak, approved 2026-12-03 as Snake (no slider: the Work chapter's one gesture is the language
// guess). The count with its noun ("68 DAYS"), one plain line under it, the dates and a verdict at the bottom. The snake eats
// one day at a time; a broken streak ends in GAME OVER, a running one keeps going.

const MAXW = W - 2 * TEXT_EDGE;
const RUN = 2.2, T0 = 0.3, END = T0 + RUN;

export interface Run {
  N: number;
  from: number;
  running: boolean;
  dates: string;
  verdict: string;
}
export function runOf(v: View): Run {
  const st = v.streak ?? { n: 1, from: 0, to: 0 };
  const N = Math.max(1, st.n);
  // Still going if it reaches the last day there is data for (today, in the current year).
  const today = Math.floor((Date.now() - Date.UTC(v.year, 0, 1)) / 864e5);
  const running = st.to >= Math.min(v.counts.length - 1, today);
  const verdict = running ? tr("Still going.", "E segue.") : N >= 30 ? tr("Grass, untouched.", "Grama? Intocada.") : N >= 7 ? tr("Then life happened.", "Aí a vida aconteceu.") : tr("Warm-up done.", "Aquecimento feito.");
  const dates = tr(`${dayLabel(v.year, st.from)} to ${running ? "today" : dayLabel(v.year, st.to)}`, `${dayLabel(v.year, st.from)} a ${running ? "hoje" : dayLabel(v.year, st.to)}`);
  return { N, from: st.from, running, dates, verdict };
}

/** Days counted at time t (1..N), easing out so the last days land slowly. */
const countAt = (N: number, t: number) => Math.max(1, Math.round(N * outCubic(clamp((t - T0) / RUN))));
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

/** The words, in two levels (COPY.md rule 4): the counting number with its noun on one line
 * ("68 DAYS"), one plain line under it; the dates and a verdict at the bottom. */
function texts(R: Run) {
  const noun = textEl(R.N === 1 ? tr("day", "dia") : tr("days", "dias"), 24, 0, LIME, { font: "bold" });
  const nounW = wpx(noun);
  const size = Math.min(104, Math.floor(fitSize(fmt(R.N), MAXW - nounW - 12) / 8) * 8);
  // Laid out on the final number; while it counts, the number stays right-aligned to the noun.
  const numW = wpx(textEl(fmt(R.N), size, 0, CREAM, { font: "hero" }));
  const left = W / 2 - (numW + 12 + nounW) / 2, numRight = left + numW;
  const nums = new Map<number, El>();
  const num = (n: number) => {
    let e = nums.get(n);
    if (!e) {
      const raw = textEl(fmt(n), size, 0, CREAM, { font: "hero" });
      nums.set(n, (e = place(raw, { left: numRight - wpx(raw), top: 120 })));
    }
    return e;
  };
  const numBottom = Math.max(...num(R.N).px.map((p) => p.y + p.s)) / PX.S;
  const nounP = place(noun, { left: numRight + 12, bottom: numBottom });
  const unit = label(tr("in a row on GitHub", "seguidos no GitHub"), 12, CREAM, { top: numBottom + 20 });
  const dates = label(R.dates, 12, MUTED, { top: 474 });
  const verdict = label(R.verdict, 12, LIME, { top: 496 });
  const cy = (120 + numBottom) / 2;
  return {
    draw(g: G, t: number) {
      const S = PX.S;
      const n = countAt(R.N, t);
      const land = t - END;
      const k = land >= 0 ? 1 + 0.25 * (1 - outBack(clamp(land / 0.4))) : 1;
      g.save();
      g.translate((W / 2) * S, cy * S);
      g.scale(k, k);
      g.translate((-W / 2) * S, -cy * S);
      fade(g, num(n), clamp(t / 0.2));
      g.restore();
      fade(g, nounP, clamp((t - 0.2) / 0.3));
      fade(g, unit, clamp((t - END + 0.1) / 0.3));
      fade(g, dates, clamp((t - END - 0.3) / 0.3));
      fade(g, verdict, clamp((t - END - 0.6) / 0.3));
    },
  };
}
const has = (v: View) => !!v.streak;

// ─── Snake: one segment per day, it slithers across a board until the streak breaks. ──

export const streakSnake: StoryDef = {
  id: "streak",
  when: has,
  // A short streak isn't something to post (rule 4 in index-c.ts).
  shareIf: (v) => (v.streak?.n ?? 0) >= 7,
  make({ v }) {
    const R = runOf(v);
    const tx = texts(R);
    // The board fits the run: cells sized so the finished snake fills most of it.
    const L = Math.min(R.N, 364);
    const C = Math.max(10, Math.min(24, Math.floor(Math.sqrt((260 * 150) / (L * 1.35)) / 2) * 2));
    const COLS = Math.floor(260 / C), ROWS = Math.min(Math.floor(150 / C), Math.max(3, Math.ceil((L * 1.35) / COLS)));
    const bx = (W - COLS * C) / 2, by = 266 + (150 - ROWS * C) / 2;
    const cell = (i: number) => {
      const r = Math.floor(i / COLS), c = i % COLS;
      return { x: bx + (r % 2 ? COLS - 1 - c : c) * C, y: by + r * C, dir: r % 2 ? -1 : 1 };
    };
    const over = place(textEl("GAME OVER", 16, 0, CREAM, { font: "bold" }), { cx: W / 2, cy: by + (ROWS * C) / 2 });
    // A blip per cell the snake eats, at most ~20 a second so a long run buzzes instead of clipping.
    const eats: Cue[] = [];
    let lastK = 0, lastAt = -1;
    for (let t = T0; t <= END; t += 1 / 120) {
      const k = Math.max(0, Math.round((countAt(R.N, t) / R.N) * L) - 1);
      if (k !== lastK && t - lastAt >= 0.05) {
        eats.push({ at: t, sfx: "blip", note: eats.length % 8, gain: 0.5 });
        lastAt = t;
      }
      lastK = k;
    }
    return {
      end: END + 1,
      // It eats day by day; a broken streak ends in GAME OVER, a running one in the level-clear jingle.
      cues: [text(0.05, 2, 0.8), ...eats, R.running ? { at: END, sfx: "win", duck: true } : { at: END, sfx: "gameover", duck: true }, ...(R.running ? [] : [{ at: END + 0.9, sfx: "down" as const, note: 2, gain: 0.6 }])],
      draw(g, t) {
        tx.draw(g, t);
        rect(g, bx - 4, by - 4, COLS * C + 8, ROWS * C + 8, BORDER);
        rect(g, bx - 2, by - 2, COLS * C + 4, ROWS * C + 4, "#111114");
        for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) rect(g, bx + c * C + C / 2 - 1, by + r * C + C / 2 - 1, 2, 2, "#1b1b20");
        const n = countAt(R.N, t);
        const k = Math.max(0, Math.round((n / R.N) * L) - 1);
        const land = t - END;
        const dead = !R.running && land > 0;
        const blink = dead && land < 0.9 ? Math.floor(land * 7) % 2 === 0 : true;
        // Food on the next cell while the run is on.
        if (!dead && k + 1 < COLS * ROWS) {
          const f = cell(k + 1);
          rect(g, f.x + C / 4, f.y + C / 4, C / 2, C / 2, CREAM, 0.6 + 0.4 * Math.sin(t * 12));
        }
        if (blink)
          for (let i = 0; i <= k; i++) {
            const c = cell(i);
            rect(g, c.x + 1, c.y + 1, C - 2, C - 2, i === k ? (dead ? "#e0704a" : LIME) : i % 2 ? LV[3] : LV[2]);
          }
        const h = cell(k);
        if (blink) rect(g, h.x + (h.dir > 0 ? C - 4 - C / 5 : 4), h.y + C / 3, Math.max(2, C / 5), Math.max(2, C / 5), BG);
        if (dead && land > 0.9) {
          const a = clamp((land - 0.9) / 0.2);
          rect(g, W / 2 - 70, by + ROWS * C / 2 - 16, 140, 32, "#0d0d0f", 0.85 * a);
          fade(g, over, a);
        }
      },
    };
  },
};
