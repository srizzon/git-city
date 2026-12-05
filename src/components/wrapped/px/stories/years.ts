import { BORDER, CREAM, LIME, MUTED, PX, TEXT_EDGE, BLEED, H, W, clamp, fitSize, label, outBack, outCubic, place, textEl, tr, wpx, type El, type G } from "../core";
import type { StoryDef } from "../story";
import type { View } from "../view";
import { foot, type Card } from "../cards";
import { faceSrc } from "./helpers-a";
import { fitLines } from "./helpers-c";
import { drawTower, makeTower, stars } from "../scene";
import { yearsCards } from "./years-cards";
import { hit, pops, riser, tease, text } from "../sound";

// #31 End: the time machine. GitHub year by year, from this year back to the dev's first
// contribution, each year with its top public repo. Hook ("This wasn't your first year." /
// "Let's rewind.") → the trip back (year + that year's top repo) → reveal "16 YEARS" / "with
// contributions on GitHub", on the street: a tower per year, the dev's face hopping back roof to
// roof. Approved 2026-12-03 (Street).

export type Yr = { year: number; total: number; top: string | null };
/** From the first year with a contribution to this one. */
const yearsOf = (v: View): Yr[] => {
  const ys = v.x?.years ?? [];
  const i = ys.findIndex((y) => y.total > 0);
  return i < 0 ? [] : ys.slice(i);
};
// Two years reads as a shrug, so it needs three years with contributions.
const has = (v: View) => yearsOf(v).filter((y) => y.total > 0).length >= 3;

const MAXW = W - 2 * TEXT_EDGE;
// The street's ground. The action buttons (share, next) take y 544-616: the city and its year
// labels end by 516, 28 clear above them, and the towers grow up to just under the reveal text.
const GR = 500;
const SAFE_T = 83;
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
function face(g: G, img: CanvasImageSource, x: number, y: number, s: number, a = 1, c = LIME) {
  if (a <= 0) return;
  rect(g, x - 2, y - 2, s + 4, s + 4, c, a);
  g.globalAlpha = a;
  g.drawImage(faceSrc(img as HTMLImageElement), x * PX.S, y * PX.S, s * PX.S, s * PX.S);
  g.globalAlpha = 1;
}

/** A repo name on one line at 12; names have no spaces to wrap at, so a long one ends in "...". */
function cut(name: string) {
  const w = (s: string) => wpx(textEl(s, 12, 0, LIME, { font: "bold" }));
  if (w(name) <= MAXW) return name;
  let n = name.length;
  while (n > 1 && w(`${name.slice(0, n)}...`) > MAXW) n--;
  return `${name.slice(0, n)}...`;
}

// ─── Shared timing and words ──────────────────────────────────

const SWAP = 2.4;
// The hook's lines from HOOK0 (one every HOOK_STEP), its sub at HOOK_SUB; at the reveal the count
// pops in over NUM_D, the noun NOUN_D after it, the plain line UNIT_D after it.
const HOOK0 = 0.1, HOOK_STEP = 0.15, HOOK_SUB = 0.8, NUM_D = 0.35, NOUN_D = 0.2, UNIT_D = 0.45;
// outBack (core.ts) first reaches its end value 5/12 of the way in.
const OVER = 5 / 12;
/** When the trip reaches the i-th year counted back from this year, and when the reveal lands. */
function timing(n: number) {
  const step = Math.min(0.45, 5 / n);
  return { step, back: (k: number) => SWAP + 0.4 + k * step, reveal: SWAP + 0.4 + n * step + 0.5 };
}

function words(ys: Yr[], top: number) {
  const f = fitLines(tr("This wasn't your first year.", "Esse não foi seu primeiro ano."), MAXW, [[24, 2], [20, 2], [20, 3]], "bold");
  const hook = f.lines.map((l, i) => label(l, f.size, LIME, { top: 96 + i * (f.size + 8), font: "bold" }));
  const sub = label(tr("Let's rewind.", "Bora voltar no tempo."), 12, CREAM, { top: hook[hook.length - 1].bottom + 14 });
  // The trip: the year, and under it that year's top public repo.
  const cap = ys.map((y) => {
    const yr = label(String(y.year), 32, CREAM, { top, font: "hero" });
    const repo = y.top ? [label(cut(y.top), 12, LIME, { top: yr.bottom + 14, font: "bold" })] : [];
    return { yr, repo };
  });
  // Reveal, two levels: "16 YEARS" on one line, then what it counts.
  // "12 YEARS" counts the years that had a contribution, so the line under it is exact.
  const n = ys.filter((y) => y.total > 0).length;
  const noun = textEl(tr("years", "anos"), 24, 0, LIME, { font: "bold" });
  const nounW = wpx(noun);
  const size = Math.min(104, Math.floor(fitSize(String(n), MAXW - nounW - 12) / 8) * 8);
  const numRaw = textEl(String(n), size, 0, CREAM, { font: "hero" });
  const total = wpx(numRaw) + 12 + nounW;
  const num = place(numRaw, { left: W / 2 - total / 2, top: 112 });
  const numBottom = Math.max(...num.px.map((p) => p.y + p.s)) / PX.S;
  const nounP = place(noun, { left: W / 2 - total / 2 + wpx(num) + 12, bottom: numBottom });
  const unit = label(tr("with contributions on GitHub", "com contribuições no GitHub"), 12, CREAM, { top: numBottom + 20 });
  const T = timing(ys.length);
  return {
    T,
    /** Index (in ys, oldest first) the trip is on at time t; -1 before it starts. */
    at(t: number) {
      if (t < T.back(0)) return -1;
      const k = Math.min(ys.length - 1, Math.floor((t - T.back(0)) / T.step));
      return ys.length - 1 - k;
    },
    draw(g: G, t: number) {
      const o = 1 - clamp((t - SWAP) / 0.3);
      hook.forEach((e, i) => fade(g, e, Math.min(o, clamp((t - HOOK0 - i * HOOK_STEP) / 0.3))));
      fade(g, sub, Math.min(o, clamp((t - HOOK_SUB) / 0.3)));
      const i = this.at(t);
      if (i >= 0 && t < T.reveal) {
        const c = cap[i];
        fade(g, c.yr, 1);
        c.repo.forEach((e) => fade(g, e, 1));
      }
      const k = clamp((t - T.reveal) / NUM_D);
      if (k > 0) {
        const S = PX.S, s = 0.6 + 0.4 * outBack(k), cy = num.box.y + num.box.h / 2;
        g.save();
        g.translate((W / 2) * S, cy);
        g.scale(s, s);
        g.translate((-W / 2) * S, -cy);
        fade(g, num, k * 2);
        g.restore();
      }
      fade(g, nounP, clamp((t - T.reveal - NOUN_D) / 0.25));
      fade(g, unit, clamp((t - T.reveal - UNIT_D) / 0.3));
    },
  };
}

/** x of each year's tower: the row spans the text grid exactly (x 40 to 320), or sits centred
 * when there are few years and the towers hit their max width. */
function rowXs(n: number, maxTw: number, gap = 3) {
  const tw = Math.min(maxTw, Math.floor((MAXW - (n - 1) * gap) / n));
  const span = n * tw + (n - 1) * gap;
  const xs = Array.from({ length: n }, (_, i) => (tw === maxTw ? W / 2 - span / 2 + i * (tw + gap) : TEXT_EDGE + Math.round((i * (MAXW - tw)) / Math.max(1, n - 1))));
  return { tw, xs };
}

const peakOf = (ys: Yr[]) => ys.reduce((b, y, i) => (y.total > ys[b].total ? i : b), 0);
const heightOf = (ys: Yr[], max: number) => (y: Yr) => 14 + Math.round(max * Math.sqrt(y.total / Math.max(1, ...ys.map((z) => z.total))));

/** Small year labels under the first, the peak and the last, kept off each other and off the edges. */
function groundYears(ys: Yr[], cxOf: (i: number) => number, y: number, acc = LIME) {
  // On the grid: the first year flush with the left text edge, the last flush with the right
  // one, the peak centred on its tower when it doesn't touch either.
  const peak = peakOf(ys), last = ys.length - 1;
  const el = (i: number) => textEl(String(ys[i].year), 8, 0, i === peak ? acc : CREAM, { font: "bold" });
  const first = place(el(0), { left: TEXT_EDGE, top: y });
  const lastRaw = el(last);
  const end = place(lastRaw, { left: W - TEXT_EDGE - wpx(lastRaw), top: y });
  const out: { i: number; el: El }[] = [{ i: 0, el: first }, { i: last, el: end }];
  if (peak !== 0 && peak !== last) {
    const raw = el(peak), w = wpx(raw), cx = cxOf(peak);
    if (cx - w / 2 > TEXT_EDGE + wpx(first) + 12 && cx + w / 2 < W - TEXT_EDGE - wpx(end) - 12) out.push({ i: peak, el: place(raw, { cx, top: y }) });
  }
  return out;
}

// ─── Street: one tower per year, built back from this year; your face hops back roof to roof ───

export const years: StoryDef = {
  id: "years",
  when: has,
  cards: (v) => (has(v) ? [summaryCard, ...yearsCards(yearsOf(v))] : []),
  make({ v, img }) {
    const ys = yearsOf(v);
    const n = ys.length;
    const Wd = words(ys, 104);
    const T = Wd.T;
    const sky = stars(31, 330);
    const { tw, xs } = rowXs(n, 40);
    const hOf = heightOf(ys, 180);
    const towers = ys.map((y, i) => makeTower(xs[i], tw, hOf(y), 100 + i));
    const peak = peakOf(ys);
    const labels = groundYears(ys, (i) => towers[i].x + tw / 2, GR + 8);
    const rise = (i: number) => T.back(n - 1 - i);
    const FS = 24;
    const LAND = T.reveal + NUM_D * OVER;
    return {
      end: T.reveal + 1.4,
      // A tease under the hook, a pop for each year the trip rewinds to (its tower rising, the face
      // hopping), tension from the oldest year into the count, which lands with a slam.
      cues: [
        tease(),
        text(HOOK0),
        text(HOOK_SUB, 4, 0.6),
        ...pops(ys.map((_, k) => T.back(k)), 0.55),
        riser(LAND, LAND - T.back(n - 1), 0.6),
        hit(LAND, "slam"),
        text(T.reveal + UNIT_D, 4, 0.6),
      ],
      draw(g, t) {
        sky(g, t);
        rect(g, 0, GR, W, H + BLEED - GR, "#121216");
        rect(g, 0, GR, W, 2, BORDER);
        g.save();
        g.beginPath();
        g.rect(0, 0, W * PX.S, GR * PX.S);
        g.clip();
        towers.forEach((tw2, i) => {
          const e = i === n - 1 ? 1 : outCubic(clamp((t - rise(i)) / 0.3));
          if (e <= 0) return;
          drawTower(g, tw2, GR + (1 - e) * tw2.h, t, { lit: i === peak ? 1 : 0.6, blink: false, on: LIME });
        });
        g.restore();
        labels.forEach(({ i, el }) => fade(g, el, clamp((t - rise(i) - 0.2) / 0.3)));
        // The face sits on this year's roof, then hops back a year at each step.
        const cur = Wd.at(t);
        const i = cur < 0 ? n - 1 : cur;
        const prev = Math.min(n - 1, i + 1);
        const k = cur < 0 ? 1 : clamp((t - rise(i)) / 0.25);
        const ax = towers[prev].x + tw / 2, bx = towers[i].x + tw / 2;
        const ay = GR - towers[prev].h, by = GR - towers[i].h;
        const fx = ax + (bx - ax) * k, fy = ay + (by - ay) * k - Math.sin(k * Math.PI) * 18;
        face(g, img, fx - FS / 2, fy - FS - 8, FS, clamp((t - 0.3) / 0.3));
        Wd.draw(g, t);
      },
    };
  },
};


// ─── Share cards ──────────────────────────────────────────────
// Like Spotify's share sheet: a re-composed 9:16 card per option, never the screen. A first-person
// label on top, one hero object in the middle, two small stats, the link at the bottom; all inside
// y 83-527, the part of a Story Instagram doesn't cover.

const CG = 416; // the cards' ground line

/** Two stats on the grid: the first flush with the left text edge, the second flush right. */
function stats(pairs: [string, string][]) {
  const room = MAXW / 2 - 8;
  return pairs.flatMap(([lab, val], i) => {
    const fits = (s: string) => wpx(textEl(s, 16, 0, CREAM, { font: "bold" })) <= room;
    let shown = val;
    if (!fits(shown)) {
      let k = val.length;
      while (k > 1 && !fits(`${val.slice(0, k)}...`)) k--;
      shown = `${val.slice(0, k)}...`;
    }
    const l = textEl(lab, 8, 0, MUTED, { font: "bold" }), v = textEl(shown, 16, 0, CREAM, { font: "bold" });
    const at = (e: El) => (i === 0 ? TEXT_EDGE : W - TEXT_EDGE - wpx(e));
    return [place(l, { left: at(l), top: 456 }), place(v, { left: at(v), top: 470 })];
  });
}
function cardTop(str: string, acc: string) {
  return label(str, 12, acc, { top: SAFE_T + 10, font: "bold" });
}

/** Every year as a tower, the peak lit with the face on it. */
const summaryCard: Card = {
  id: "years",
  get name() { return tr("Time machine", "Máquina do tempo"); },
  draw(g, { v, img, acc }) {
    const ys = yearsOf(v);
    const n = ys.filter((y) => y.total > 0).length;
    const peak = peakOf(ys);
    stars(31, 400)(g, 0);
    const top = cardTop(tr("My GitHub years", "Meus anos no GitHub"), acc);
    top.real(g);
    const noun = textEl(tr("years", "anos"), 20, 0, acc, { font: "bold" });
    const numRaw = textEl(String(n), 72, 0, CREAM, { font: "hero" });
    const total = wpx(numRaw) + 10 + wpx(noun);
    const num = place(numRaw, { left: W / 2 - total / 2, top: top.bottom + 22 });
    const nb = Math.max(...num.px.map((p) => p.y + p.s)) / PX.S;
    num.real(g);
    place(noun, { left: W / 2 - total / 2 + wpx(num) + 10, bottom: nb }).real(g);
    const { tw, xs } = rowXs(ys.length, 36);
    const hOf = heightOf(ys, 150);
    const towers = ys.map((y, i) => makeTower(xs[i], tw, Math.min(hOf(y), CG - nb - 70), 100 + i));
    towers.forEach((t2, i) => drawTower(g, t2, CG, 0, { lit: i === peak ? 1 : 0.6, blink: false, on: acc }));
    rect(g, TEXT_EDGE, CG, MAXW, 2, BORDER);
    groundYears(ys, (i) => towers[i].x + tw / 2, CG + 8, acc).forEach(({ el }) => el.real(g));
    face(g, img, towers[peak].x + tw / 2 - 12, CG - towers[peak].h - 32, 24, 1, acc);
    rect(g, TEXT_EDGE, 446, MAXW, 1, BORDER);
    const p = ys[peak];
    stats([[tr("PEAK YEAR", "ANO DE PICO"), String(p.year)], [tr("TOP REPO THAT YEAR", "REPO TOP DO ANO"), p.top ?? "-"]]).forEach((e) => e.real(g));
    foot(g, acc);
  },
};
