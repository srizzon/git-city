import { BORDER, CREAM, TEXT_EDGE, W, cutTo, fmt, mix, rnd, setSeed, tr, type G } from "../core";
import { foot, type Card } from "../cards";
import type { View } from "../view";
import { MAXW, RIGHT, cardLabel, fitIn, framedFace, pctSign, rect, text } from "./card-kit";

// #20 Growth's share cards (shared only at 2x or more). Why people post it: "I did 4x last year" is a
// flex with a built-in before/after. Every card puts the two years side by side and lands on the multiple.

const INK = "#0d0d0f";
const UP = "#4ade80";
function mult(v: View) {
  const last = v.x!.lastYear!;
  const r = v.total / last;
  const r1 = r.toFixed(1);
  const times = r >= 10 || r1.endsWith(".0") ? `${Math.round(r)}x` : `${r1.replace(".", tr(".", ","))}x`;
  return { last, r, times, pct: Math.round((r - 1) * 100) };
}

// ─── 1. Before / after: last year's face small and grey, this year's big and sharp ──

function greyFace(g: G, img: CanvasImageSource, x: number, y: number, s: number) {
  const n = 10;
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const cg = c.getContext("2d", { willReadFrequently: true })!;
  cg.drawImage(img, 0, 0, n, n);
  try {
    const d = cg.getImageData(0, 0, n, n);
    for (let i = 0; i < d.data.length; i += 4) {
      const l = 0.3 * d.data[i] + 0.59 * d.data[i + 1] + 0.11 * d.data[i + 2];
      d.data[i] = d.data[i + 1] = d.data[i + 2] = 40 + l * 0.45;
    }
    cg.putImageData(d, 0, 0);
  } catch {
    // A tainted avatar stays in colour.
  }
  rect(g, x - 2, y - 2, s + 4, s + 4, "#3a3a44");
  framedFace(g, c, x, y, s, "#3a3a44", 0, n);
}

const beforeCard: Card = {
  id: "growth-before-after",
  get name() {
    return tr("Before and after", "Antes e depois");
  },
  draw(g, { v, img, acc }) {
    const M = mult(v);
    const L = cardLabel(tr(`Me, ${v.year - 1} vs ${v.year}`, `Eu, ${v.year - 1} vs ${v.year}`), acc);
    L.draw(g);
    // Faces scaled by the multiple (area), bottoms on one line, the old one capped so it still reads.
    const BIG = 144, SM = Math.max(40, Math.round(BIG / Math.sqrt(Math.min(16, M.r))));
    const gap = 32, total = SM + gap + BIG;
    const x0 = W / 2 - total / 2;
    const blockH = BIG + 24 + 8 + 8 + 16 + 32 + 72;
    const top = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
    const base = top + BIG;
    greyFace(g, img, x0, base - SM, SM);
    framedFace(g, img, x0 + SM + gap, top, BIG, acc, 4, 32);
    const ly = base + 24;
    text(String(v.year - 1), 12, CREAM, { top: ly, cx: x0 + SM / 2 }, "bold").draw(g);
    text(fmt(M.last), 16, CREAM, { top: ly + 20, cx: x0 + SM / 2 }, "bold").draw(g);
    text(String(v.year), 12, acc, { top: ly, cx: x0 + SM + gap + BIG / 2 }, "bold").draw(g);
    text(fmt(v.total), 16, CREAM, { top: ly + 20, cx: x0 + SM + gap + BIG / 2 }, "bold").draw(g);
    const t = text(M.times, 72, acc, { top: ly + 16 + 12 + 32 }, "hero");
    t.draw(g);
    foot(g, acc);
  },
};

// ─── 2. Ticker: the dev as a stock that went up, the year's line chart ───────────────

const tickerCard: Card = {
  id: "growth-ticker",
  get name() {
    return tr("Stock", "Ação");
  },
  draw(g, { v, acc }) {
    const M = mult(v);
    const L = cardLabel(tr("My stock this year", "Minhas ações esse ano"), acc);
    L.draw(g);
    const sym = `$${v.login.toUpperCase()}`;
    const s = text(cutTo(sym, 16, MAXW, "bold"), fitIn(sym, MAXW, [16, 12], "bold"), CREAM, { top: L.bottom + 32, left: TEXT_EDGE }, "bold");
    s.draw(g);
    text(tr("CONTRIBUTIONS", "CONTRIBUIÇÕES"), 12, CREAM, { top: s.bottom + 12, left: TEXT_EDGE }, "bold").draw(g);
    // The change: an up triangle, +N, a drawn %.
    const pv = `+${fmt(M.pct)}`;
    const ps = fitIn(pv, MAXW - 64, [56, 48, 40], "hero");
    const py = s.bottom + 40;
    for (let k = 0; k < 6; k++) rect(g, TEXT_EDGE + 12 - k * 2, py + 8 + k * 4, 4 + k * 4, 4, UP);
    const p = text(pv, ps, UP, { top: py, left: TEXT_EDGE + 32 }, "hero");
    p.draw(g);
    pctSign(g, p.right + 8, p.bottom, Math.round(ps / 7), UP);
    // The chart: last year's level, then a climb with noise to this year's.
    const CX0 = TEXT_EDGE, CW = MAXW, CY0 = p.bottom + 40, CH = 448 - CY0;
    for (let i = 1; i < 4; i++) rect(g, CX0, CY0 + (CH * i) / 4, CW, 1, BORDER);
    setSeed(7);
    const N = 70, lo = CY0 + CH - 12, hi = CY0 + 8;
    let prev = lo;
    for (let i = 0; i < N; i++) {
      const f = i / (N - 1);
      const trend = lo - (lo - hi) * Math.pow(f, 1.6);
      const y = Math.round(Math.max(hi, Math.min(lo, trend + (rnd() - 0.5) * 18 * (1 - f * 0.5))));
      const x = CX0 + Math.round(f * (CW - 4));
      const y0 = Math.min(prev, y), y1 = Math.max(prev, y);
      rect(g, x, y0, 4, Math.max(4, y1 - y0), UP);
      rect(g, x, y + 4, 4, CY0 + CH - y - 4, mix(UP, INK, 0.85));
      prev = y;
    }
    rect(g, CX0, CY0 + CH, CW, 2, BORDER);
    text(String(v.year - 1), 12, CREAM, { top: CY0 + CH + 10, left: CX0 }, "bold").draw(g);
    text(String(v.year), 12, CREAM, { top: CY0 + CH + 10, right: RIGHT }, "bold").draw(g);
    foot(g, acc);
  },
};

// ─── 3. Towers: last year's building beside this year's, each as tall as its contributions ──

const towersCard: Card = {
  id: "growth-towers",
  get name() {
    return tr("Two buildings", "Dois prédios");
  },
  draw(g, { v, acc }) {
    const M = mult(v);
    const L = cardLabel(tr(`My building, ${v.year - 1} vs ${v.year}`, `Meu prédio, ${v.year - 1} vs ${v.year}`), acc);
    L.draw(g);
    const h = text(M.times, 72, acc, { top: L.bottom + 32 }, "hero");
    h.draw(g);
    const c = text(tr("more contributions", "mais contribuições"), 12, CREAM, { top: h.bottom + 16 }, "bold");
    c.draw(g);
    // Two buildings on one ground line; heights scale with the year's contributions.
    const GR = 444, HMAX = GR - (c.bottom + 64);
    const BW = 104, gap = 40, xa = W / 2 - gap / 2 - BW, xb = W / 2 + gap / 2;
    const hb = HMAX, ha = Math.max(28, Math.round(HMAX / M.r));
    setSeed(11);
    const tower = (x: number, hh: number, lit: boolean) => {
      rect(g, x, GR - hh, BW, hh, "#1c1c22");
      for (let y = GR - hh + 10; y < GR - 12; y += 14)
        for (let xx = x + 10; xx < x + BW - 10; xx += 14) rect(g, xx, y, 6, 8, lit ? (rnd() < 0.8 ? acc : mix(acc, INK, 0.55)) : rnd() < 0.3 ? "#4a4a54" : "#2a2a32");
    };
    tower(xa, ha, false);
    tower(xb, hb, true);
    rect(g, TEXT_EDGE, GR, MAXW, 2, BORDER);
    text(fmt(M.last), 16, CREAM, { top: GR - ha - 28, cx: xa + BW / 2 }, "bold").draw(g);
    text(fmt(v.total), 16, CREAM, { top: GR - hb - 28, cx: xb + BW / 2 }, "bold").draw(g);
    text(String(v.year - 1), 12, CREAM, { top: GR + 14, cx: xa + BW / 2 }, "bold").draw(g);
    text(String(v.year), 12, acc, { top: GR + 14, cx: xb + BW / 2 }, "bold").draw(g);
    foot(g, acc);
  },
};

// ─── 4. Dots: one dot per contribution, last year's share grey, the growth lit ────────

const dotsCard: Card = {
  id: "growth-dots",
  get name() {
    return tr("Dots", "Pontos");
  },
  draw(g, { v, acc }) {
    const M = mult(v);
    const L = cardLabel(tr(`My ${v.year} vs ${v.year - 1}`, `Meu ${v.year} vs ${v.year - 1}`), acc);
    L.draw(g);
    const big = `+${fmt(v.total - M.last)}`;
    const h = text(big, fitIn(big, MAXW, [72, 56, 48, 40], "hero"), CREAM, { top: L.bottom + 32 }, "hero");
    h.draw(g);
    const c = text(tr(`contributions more than ${v.year - 1}`, `contribuições a mais que ${v.year - 1}`), 12, acc, { top: h.bottom + 16 }, "bold");
    c.draw(g);
    // The field: one dot per contribution (or per k when there are too many), first the grey ones.
    const FY = c.bottom + 32, FH = 432 - FY;
    const maxDots = Math.floor(MAXW / 3) * Math.floor(FH / 3);
    const k = Math.max(1, Math.ceil(v.total / maxDots));
    const nd = Math.ceil(v.total / k), nl = Math.round(M.last / k);
    // Columns chosen so the field fills the box's shape; the dot keeps a third of its pitch as gap.
    const cols = Math.ceil(Math.sqrt((nd * MAXW) / FH)), rows = Math.ceil(nd / cols);
    const pitch = Math.min(MAXW / cols, FH / rows), d = Math.max(1.5, pitch * 0.66);
    const x0 = TEXT_EDGE + (MAXW - cols * pitch) / 2;
    for (let i = 0; i < nd; i++) rect(g, x0 + (i % cols) * pitch, FY + Math.floor(i / cols) * pitch, d, d, i < nl ? "#3a3a44" : acc);
    const cap = tr(`grey = ${v.year - 1}, lit = the rest`, `cinza = ${v.year - 1}, aceso = o resto`);
    text(cap, fitIn(cap, MAXW, [12], "bold"), CREAM, { top: FY + rows * pitch + 16 }, "bold").draw(g);
    foot(g, acc);
  },
};

export const growthCards = (v: View): Card[] => (v.x?.lastYear && v.total >= v.x.lastYear * 2 ? [beforeCard, tickerCard, towersCard, dotsCard] : []);
