import { TOP, CREAM, LIME, LV, MUTED, PX, TEXT_EDGE, W, clamp, fmt, label, outBack, outCubic, place, rnd, setSeed, textEl, tr, wpx, type El, type G } from "../core";
import type { StoryDef } from "../story";
import type { View } from "../view";
import { fitLines } from "./helpers-c";
import { hit, riser, text, ticks } from "../sound";

// #18 hidden, the contributions to private repos (a count only, never names). Approved 2026-12-03 as
// Iceberg "nobody": the private share is the hero, one sentence, the iceberg with the waterline at the
// real share, the raw count small at the bottom. Made to be shared by devs at private companies.

const MAXW = W - 2 * TEXT_EDGE;
const RUN = 2.0, T0 = 0.3, END = T0 + RUN;
// After the count lands: the sentence's lines from LINES_AT, the raw count small at COUNT_AT.
const LINES_AT = END + 0.1, COUNT_AT = END + 0.5;

export interface Hid {
  n: number;
  share: number;
  word: string;
  fact: string;
  verdict: string;
}
export function hidOf(v: View): Hid {
  const n = v.x?.priv ?? 0;
  const share = Math.min(1, n / Math.max(1, v.total));
  const pct = Math.round(share * 100);
  const word = share >= 0.6 ? tr("Top secret", "Ultrassecreto") : share >= 0.35 ? tr("Classified", "Confidencial") : tr("Off the record", "Em off");
  const verdict = share >= 0.6 ? tr("NDA energy.", "Energia de NDA.") : share >= 0.35 ? tr("Need-to-know basis.", "Só com crachá.") : tr("Side quests, hidden.", "Missões secretas.");
  return { n, share, word, fact: tr(`${pct}% of your year.`, `${pct}% do seu ano.`), verdict };
}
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

/** One hero (the share of the year,
 * counting up), one sentence, the picture, and the raw count small at the bottom. Nothing else. */
function heroText(H: Hid, line: string) {
  const pct = Math.round(H.share * 100);
  // The pixel fonts have no usable "%": the number is the hero and a "%" is drawn in blocks beside it.
  const C = 6, PW = 5 * C;
  const nums = new Map<number, { d: El; px: number }>();
  const num = (n: number) => {
    let e = nums.get(n);
    if (!e) {
      const d = textEl(String(n), 96, 0, LIME, { font: "hero" });
      const left = W / 2 - (wpx(d) + 10 + PW) / 2;
      place(d, { left, top: TOP });
      nums.set(n, (e = { d, px: left + wpx(d) + 10 }));
    }
    return e;
  };
  const pctSign = (g: G, x: number, a: number) => {
    const y = 92 + (d0H - 7 * C) / 2;
    rect(g, x, y, 2 * C, 2 * C, LIME, a);
    rect(g, x + 3 * C, y + 5 * C, 2 * C, 2 * C, LIME, a);
    for (let i = 0; i < 7; i++) rect(g, x + Math.round(((6 - i) * 4 * C) / 6), y + i * C, C, C, LIME, a);
  };
  const d0H = (() => {
    const e = textEl("0", 96, 0, LIME, { font: "hero" });
    const ys = e.px.map((q) => q.y);
    return (Math.max(...e.px.map((q) => q.y + q.s)) - Math.min(...ys)) / PX.S;
  })();
  const l = fitLines(line, MAXW, [[16, 2], [12, 2]], "bold");
  const lines = l.lines.map((x, i) => label(x, l.size, CREAM, { top: 204 + i * (l.size + 8), font: "bold" }));
  const count = label(tr(`${fmt(H.n)} private contributions`, `${fmt(H.n)} contribuições privadas`), 12, MUTED, { top: 486 });
  return {
    draw(g: G, t: number) {
      const S = PX.S;
      const land = t - END;
      const k = land >= 0 ? 1 + 0.2 * (1 - outBack(clamp(land / 0.4))) : 1;
      g.save();
      g.translate((W / 2) * S, 140 * S);
      g.scale(k, k);
      g.translate((-W / 2) * S, -140 * S);
      const e = num(countAt(pct, t));
      fade(g, e.d, clamp(t / 0.2));
      pctSign(g, e.px, clamp(t / 0.2));
      g.restore();
      lines.forEach((e, i) => fade(g, e, clamp((t - LINES_AT - i * 0.1) / 0.3)));
      fade(g, count, clamp((t - COUNT_AT) / 0.3));
    },
  };
}

const has = (v: View) => !!v.x && v.x.priv >= 50 && v.x.priv / Math.max(1, v.total) >= 0.2;

// ─── Iceberg: what people saw sticks out of the water; the private part is the bulk below. ──

const icebergWith = (line: () => string): StoryDef => ({
  id: "hidden",
  when: has,
  make({ v }) {
    const H = hidOf(v);
    const tx = heroText(H, line());
    const top = 276, bottom = 452, HT = bottom - top;
    const water = Math.round(top + 16 + (HT - 32) * (1 - H.share));
    setSeed(11);
    const jag = Array.from({ length: 120 }, () => Math.round((rnd() - 0.5) * 3) * 2);
    // Width of the berg at height y: a peak above the waterline, a wide mass below.
    const widthAt = (y: number) => {
      if (y < water) {
        const f = (y - top) / Math.max(1, water - top);
        return 14 + 110 * Math.pow(f, 0.8);
      }
      const f = (y - water) / Math.max(1, bottom - water);
      return (124 + 110 * Math.sin(Math.min(1, f * 1.4) * Math.PI * 0.5)) * (f > 0.7 ? 1 - (f - 0.7) / 0.3 * 0.7 : 1);
    };
    const pct = Math.round(H.share * 100);
    return {
      end: END + 1,
      // The number shows, ticks up as the berg fills under the water, slams big on the landing, then
      // the sentence and the raw count.
      cues: [text(0.05, 2, 0.8), ...ticks(T0, END, (t) => countAt(pct, t), 0.4), riser(END, RUN / 2, 0.7), hit(END, "slam"), text(LINES_AT, 4, 0.6), text(COUNT_AT, 3, 0.5)],
      draw(g, t) {
        tx.draw(g, t);
        // The part under water lights up from the waterline down as the count climbs.
        const k = outCubic(clamp((t - T0) / RUN));
        const reveal = water + (bottom - water) * k;
        for (let y = top; y < bottom; y += 4) {
          const i = Math.floor((y - top) / 4);
          const w = Math.round(widthAt(y) / 4) * 4 + jag[i % jag.length];
          const x = W / 2 - w / 2 + jag[(i + 7) % jag.length];
          if (y < water) rect(g, x, y, w, 4, i % 3 ? CREAM : "#cfc4b0", clamp(t / 0.3));
          else if (y < reveal) rect(g, x, y, w, 4, i % 3 ? LV[3] : LV[2]);
          else rect(g, x, y, w, 4, "#16161c");
        }
        // Water over the bottom part, a moving surface line.
        rect(g, TEXT_EDGE - 20, water, W - 2 * (TEXT_EDGE - 20), bottom - water, "#0b1420", 0.45);
        for (let x = TEXT_EDGE - 20; x < W - TEXT_EDGE + 20; x += 8) rect(g, x, water - 1 + Math.round(Math.sin(t * 3 + x * 0.08)), 6, 2, LIME, 0.7);
      },
    };
  },
});

export const hidden = icebergWith(() => tr("of your year, nobody gets to see.", "do seu ano, ninguém pode ver."));
