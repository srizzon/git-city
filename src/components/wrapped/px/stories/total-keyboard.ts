import { TOP, BORDER, CREAM, LIME, LV, PX, RAISED, TEXT_EDGE, BLEED, H, W, clamp, fmt, label, L as Lbl, outBack, textEl, tr, wpx, type El, type G } from "../core";
import { ambient } from "../scene";
import type { StoryDef } from "../story";
import type { View } from "../view";
import { plural } from "./helpers-a";

// #5 Total (approved 2026-12-02): Spotify's minutes reveal in Git City words. A small word over a huge
// number, the number speeding up through tiers (git init → touch grass, cut from Git City's real 2026
// spread, rounded (Sam, 2026-12-07): p25 ~50, median ~200, p75 ~1k, then 2k, 4k, 5k, 6k, 10k, 12k, 15k, 20k, 30k so the
// top tenth doesn't all read "10x dev", and 40k (about the top 0.1%) is the bot. From 12k up the titles joke that the AI did most of it; everyone gets "git init") and
// landing with a slam: it overshoots, the screen flashes the tier colour, squares burst. Under it, the
// keyboard from the hook's joke types by itself, as busy as the dev's year; on the slam Enter pops.

const MAXW = W - 2 * TEXT_EDGE;

const mix = (a: string, b: string, k: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(",")})`;
};

export const tiers = () => [
  { n: 0, word: "git init", color: CREAM },
  { n: 50, word: tr("It compiles", "Compilou"), color: mix(CREAM, LIME, 0.35) },
  { n: 200, word: tr("Shipped", "Foi pra prod"), color: LV[3] },
  { n: 1000, word: tr("Cracked", "Brabo"), color: mix(LV[3], LIME, 0.5) },
  { n: 2000, word: tr("10x dev", "Dev 10x"), color: LIME },
  { n: 4000, word: tr("Never logs off", "Mora no terminal"), color: LIME },
  { n: 5000, word: tr("Commit machine", "Máquina de commit"), color: LIME },
  { n: 6000, word: tr("No weekends", "Sem fim de semana"), color: LIME },
  { n: 10000, word: tr("Touch grass", "Vai tocar grama"), color: LIME },
  { n: 12000, word: tr("Tab, tab, tab", "Só aperta Tab"), color: LIME },
  { n: 15000, word: tr("Accept all", "Aceita tudo"), color: LIME },
  { n: 20000, word: tr("Vibe coder", "Vibe coder"), color: LIME },
  { n: 30000, word: tr("AI's favorite", "Favorito da IA"), color: LIME },
  { n: 40000, word: tr("Is this a bot?", "É bot?"), color: LIME },
];

const fitBold = (str: string, sizes: number[]) => sizes.find((z) => wpx(textEl(str, z, 0, CREAM, { spacing: 1, font: "bold" })) <= MAXW) ?? sizes[sizes.length - 1];

const T0 = 0.25, RUN = 2.6;

/** The count with its slam landing. `progress(t)` 0..1 drives the value; default speeds up to the end. */
function counter(v: View, top: number, progress?: (t: number) => number) {
  const N = v.total, T = tiers();
  const NS = [72, 64, 56, 48].find((s) => wpx(textEl(fmt(N), s, 0, LIME, { spacing: 1, font: "hero" })) <= MAXW) ?? 48;
  const numTop = top + 16 + 24, unitTop = numTop + NS + 24, cy = numTop + NS / 2;
  const END = T0 + RUN;
  const prog = progress ?? ((t: number) => Math.pow(clamp((t - T0) / RUN), 2.6));
  const value = (t: number) => (t >= END ? N : Math.round(N * prog(t)));
  const tierIdx = (n: number) => T.reduce((a, tier, i) => (tier.n <= n ? i : a), 0);
  const cache = new Map<string, El>();
  const get = (key: string, make: () => El) => {
    if (!cache.has(key)) {
      if (cache.size > 400) cache.clear();
      cache.set(key, make());
    }
    return cache.get(key)!;
  };
  const unitStr = plural(N, tr("contribution", "contribuição"), tr("contributions", "contribuições"));
  const colorAt = (ti: number, t: number) => (ti === T.length - 1 && t > END && Math.floor(t * 3) % 2 ? CREAM : T[ti].color);
  const finalI = tierIdx(N), fc = T[finalI].color;
  const bits = Array.from({ length: 46 }, (_, i) => {
    const a = (i / 46) * Math.PI * 2 + Math.sin(i * 7.1) * 0.3;
    const sp = 120 + ((i * 37) % 90);
    return { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, c: LV[1 + (i % 4)], s: 4 + (i % 3) * 2 };
  });
  return {
    N, T, END, value, tierIdx, unitTop, cy, finalI,
    draw(g: G, t: number) {
      const S = PX.S;
      const n = value(t), ti = tierIdx(n), c = colorAt(ti, t);
      const land = t - END;
      if (land >= 0) {
        const fl = 1 - clamp(land / 0.35);
        if (fl > 0) {
          g.globalAlpha = 0.35 * fl;
          g.fillStyle = fc;
          g.fillRect(0, -BLEED * S, W * S, (H + 2 * BLEED) * S);
          g.globalAlpha = 1;
        }
        const bt = clamp(land / 1.1);
        if (bt < 1) {
          g.globalAlpha = 1 - bt;
          for (const b of bits) {
            g.fillStyle = b.c;
            g.fillRect((W / 2 + b.vx * land) * S, (cy + b.vy * land + 260 * land * land) * S, b.s * S, b.s * S);
          }
          g.globalAlpha = 1;
        }
      }
      // Each new word pops in.
      const a = clamp((t - 0.05) / 0.2);
      const ws = land >= 0.15 ? fitBold(T[ti].word, [24, 20, 16]) : 16;
      const word = get(`w${ti}|${c}|${ws}`, () => label(T[ti].word, ws, c, { top: top - (ws - 16), font: "bold" }));
      const unit = get(`u|${c}`, () => label(unitStr, 16, c, { top: unitTop, font: "bold" }));
      const num = get(`n${n}|${c}`, () => label(fmt(n), NS, c, { top: numTop, font: "hero" }));
      g.globalAlpha = a;
      word.real(g);
      unit.real(g);
      const k = land >= 0 ? 1 + 0.3 * (1 - outBack(clamp(land / 0.4))) : 1;
      g.save();
      g.translate((W / 2) * S, cy * S);
      g.scale(k, k);
      g.translate((-W / 2) * S, -cy * S);
      num.real(g);
      g.restore();
      g.globalAlpha = 1;
    },
  };
}

const rect = (g: G, x: number, y: number, w: number, h: number, c: string) => {
  const S = PX.S;
  g.fillStyle = c;
  g.fillRect(x * S, y * S, w * S, h * S);
};

export const totalKeyboard: StoryDef = {
  id: "total",
  when: (v) => v.total > 0,
  // A small year isn't something to post (rule 4 in index-c.ts).
  shareIf: (v) => v.total >= 200, // from "Shipped" up
  make({ v }) {
    const C = counter(v, TOP + 8); // the ladder word (24 at most) tops out at TOP
    const amb = ambient(61);
    // 4 rows of keys, offset like a real board, Enter wide on the right of row 3, a space bar under.
    const K = 21, G2 = 4, KX = TEXT_EDGE;
    const keys: { x: number; y: number; w: number; enter?: boolean }[] = [];
    const KY = 330; // the board right under the count, not adrift at the bottom
    const rowsN = [11, 10, 9, 9];
    rowsN.forEach((n, r) => {
      const off = [0, 6, 12, 18][r];
      for (let i = 0; i < n; i++) keys.push({ x: KX + off + i * (K + G2), y: KY + r * (K + G2), w: K });
    });
    // Enter: the end of row 3 (index of row 2's last key + one wide key).
    const r2 = KY + 2 * (K + G2);
    keys.push({ x: KX + 12 + 9 * (K + G2), y: r2, w: W - TEXT_EDGE - (KX + 12 + 9 * (K + G2)), enter: true });
    keys.push({ x: KX + 60, y: KY + 4 * (K + G2), w: W - 2 * TEXT_EDGE - 120 });
    const enterI = keys.findIndex((k) => k.enter);
    // A quiet year types quietly: 9 contributions barely touch the keys, 10k hammer them.
    const busy = clamp(Math.log10(v.total + 1) / 4);
    const enterLbl = Lbl("↵", 12, LIME, keys[enterI].x + keys[enterI].w / 2 - 5, r2 + 6, "bold");
    return {
      end: C.END + 1.2,
      draw(g, t) {
        amb(g, t, t > T0 && t < C.END ? -40 : -8);
        C.draw(g, t);
        const a = clamp((t - 0.1) / 0.3);
        if (a <= 0) return;
        g.globalAlpha = a;
        const land = t - C.END;
        // Speed of typing follows the count's speed.
        const sp = t < C.END ? Math.pow(clamp((t - T0) / RUN), 1.6) : 0;
        const tick = Math.floor(t * (6 + 30 * sp));
        keys.forEach((k, i) => {
          let lit = false;
          if (t > T0 && t < C.END) {
            const h = Math.sin((i * 13.1 + tick * 7.7) * 12.9898) * 43758.5453;
            lit = h - Math.floor(h) < (0.03 + 0.4 * sp) * (0.25 + 0.75 * busy);
          }
          if (land >= 0 && land < 0.25) lit = true;
          const pop = k.enter && land >= 0 ? -10 * (1 - outBack(clamp((land - 0.1) / 0.4))) - 3 * Math.max(0, 1 - Math.abs(land - 0.25) * 4) : 0;
          const enterOn = k.enter && land >= 0;
          rect(g, k.x, k.y + pop, k.w, K, lit || enterOn ? LIME : RAISED);
          if (!lit && !enterOn) {
            rect(g, k.x, k.y + pop + K - 3, k.w, 3, BORDER);
          }
        });
        if (land < 0) enterLbl.real(g);
        g.globalAlpha = 1;
      },
    };
  },
};
