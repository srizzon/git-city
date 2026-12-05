// The cards at the end of the Wrapped, in the bento look: Tiles (always first), the year, the
// code, and the challenge for a friend. Laid out in story units on the Instagram safe zone (83-527).

import { BG, BORDER, CREAM, LIME, LV, MONTH_SHORT, MUTED, W, fmt, mix, rnd, setSeed, tr, type G } from "./core";
import { foot, type Card } from "./cards";
import type { View } from "./view";
import { fitIn, pctSign, pixFace, rect, text, widthOf } from "./stories/card-kit";
import { tiers } from "./stories/total-keyboard";

const X = 28, WW = W - 2 * X, GAP = 8, PAD = 12, TILE = "#18181c";
const HALF = (WW - GAP) / 2;

const titleOf = (v: View) => [...tiers()].reverse().find((t) => v.total >= t.n)!.word;
const cut = (s: string, size: number, room: number, font: "pixel" | "bold" = "pixel") => {
  let t = s;
  while (t.length > 3 && widthOf(t, size, font) > room) t = t.slice(0, -1);
  return t === s ? s : `${t.slice(0, -1)}..`;
};

// The tile colours: the picked accent first, then the other four, or all dark in mono.
interface Ink { fill: string; ink: string; soft: string }
// The tile colours: the picked accent on the lead tile, the rest dark.
function palette(acc: string): Ink[] {
  const dark: Ink = { fill: TILE, ink: CREAM, soft: MUTED };
  return [{ fill: acc, ink: BG, soft: mix(acc, BG, 0.55) }, dark, dark, dark, dark];
}

function tile(g: G, x: number, y: number, w: number, h: number, fill: string) {
  rect(g, x, y, w, h, fill);
  if (fill === TILE) {
    rect(g, x, y, w, 2, BORDER);
    rect(g, x, y + h - 2, w, 2, BORDER);
    rect(g, x, y, 2, h, BORDER);
    rect(g, x + w - 2, y, 2, h, BORDER);
  }
}
const label = (g: G, s: string, x: number, y: number, c: string) => text(s, 12, c, { top: y, left: x }).draw(g);
function value(g: G, s: string, x: number, y: number, c: string, room: number, sizes = [32, 28, 24, 20, 16, 12]) {
  const z = fitIn(s, room, sizes, "bold");
  return text(z === 12 ? cut(s, 12, room, "bold") : s, z, c, { top: y, left: x }, "bold");
}

// Photo, the card's name and the handle, with the Top x% badge when there is one.
function header(g: G, v: View, img: CanvasImageSource, name: string, p: Ink[]) {
  const top = 83, AV = 48;
  pixFace(g, img, X, top, AV);
  value(g, name, X + AV + 12, top + 6, CREAM, WW - AV - 12, [24, 20, 16]).draw(g);
  const h = text("@" + v.login, 12, MUTED, { top: top + 34, left: X + AV + 12 });
  h.draw(g);
  badge(g, v, h.right + 10, top + 30, X + WW, p[0].fill);
  return top + AV + 12;
}

// Status worth posting: "Top x%" only up to 20%, else "better than x%" from 50%, else nothing.
// Nobody posts "I was in the middle".
export function status(v: View): string | null {
  if (v.topPercent != null && v.topPercent <= 20) return `TOP ${v.topPercent}`;
  if (v.beatPercent != null && v.beatPercent >= 50) return tr(`BETTER THAN ${v.beatPercent}`, `MELHOR QUE ${v.beatPercent}`);
  return null;
}
function badge(g: G, v: View, bx: number, y: number, right: number, fill: string) {
  const s = status(v);
  if (!s) return;
  const bw = widthOf(s, 12, "bold") + 24;
  if (bx + bw > right) return;
  rect(g, bx, y, bw, 18, fill);
  text(s, 12, BG, { top: y + 4, left: bx + 6 }, "bold").draw(g);
  pctSign(g, bx + bw - 13, y + 4 + 9, 1.4, BG);
}

// A total under Git City's median (211) is not something to show off: those cards lead with who
// you were instead, and the number goes small.
export const weak = (v: View) => v.total < 211;
function yearGraph(g: G, v: View, y: number, acc: string, x0 = X, w0 = WW) {
  const cell = w0 / 53;
  for (let d = 0; d < v.levels.length; d++) {
    const slot = d + v.jan1Mon, w = Math.floor(slot / 7), r = slot % 7, lv = v.levels[d];
    rect(g, x0 + w * cell, y + r * cell, cell - 1, cell - 1, lv === 0 ? "#1e1e24" : mix(LV[1], acc, lv / 4));
  }
  return y + 7 * cell;
}

// ─── The background: the landing hero's dot grid (DotGlow.tsx) ───────────────
// A faint dot every 12 units over the whole card, and a few dots lit like contributions,
// so the card is never a flat black. The tiles sit on top and cover it.

function dots(g: G) {
  const P = 12;
  for (let y = P / 2; y < 640; y += P) for (let x = P / 2; x < W; x += P) rect(g, x - 0.75, y - 0.75, 1.5, 1.5, "#26262d");
  setSeed(7);
  for (let i = 0; i < 26; i++) {
    const x = Math.floor(rnd() * (W / P)) * P + P / 2, y = Math.floor(rnd() * (640 / P)) * P + P / 2;
    rect(g, x - 1.5, y - 1.5, 3, 3, rnd() > 0.7 ? LIME : "#5a6e1a");
  }
}

// ─── The cards ──────────────────────────────────────────────────────────────

function overview(): Card {
  return {
    id: "end-year",
    get name() { return tr("My year", "Meu ano"); },
    draw(g, { v, img, acc }) {
      dots(g);
      const p = palette(acc);
      let y = header(g, v, img, tr(`My ${v.year}`, `Meu ${v.year}`), p);
      // Contributions, with the twelve months under the number.
      const w1 = 184, w2 = WW - w1 - GAP, h1 = 104;
      tile(g, X, y, w1, h1, p[0].fill);
      label(g, tr("Contributions", "Contribuições"), X + PAD, y + PAD, p[0].soft);
      value(g, fmt(v.total), X + PAD, y + 32, p[0].ink, w1 - 2 * PAD).draw(g);
      const max = Math.max(1, ...v.months), bw = (w1 - 2 * PAD - 11 * 2) / 12;
      v.months.forEach((m, i) => {
        const h = Math.max(2, (m / max) * 26);
        rect(g, X + PAD + i * (bw + 2), y + h1 - PAD - h, bw, h, i === v.bestMonth ? p[0].ink : p[0].soft);
      });
      const x2 = X + w1 + GAP;
      tile(g, x2, y, w2, h1, p[1].fill);
      label(g, tr("Streak", "Sequência"), x2 + PAD, y + PAD, p[1].soft);
      value(g, String(v.streak?.n ?? 0), x2 + PAD, y + 32, p[1].ink, w2 - 2 * PAD).draw(g);
      label(g, tr("days", "dias"), x2 + PAD, y + 70, p[1].ink);
      label(g, tr("in a row", "seguidos"), x2 + PAD, y + 84, p[1].ink);
      y += h1 + GAP;
      // Best month and favourite day.
      const h2 = 64;
      const pair: [string, string, Ink][] = [[tr("Best month", "Melhor mês"), MONTH_SHORT[v.bestMonth] ?? "-", p[2]], [tr("Favourite day", "Dia favorito"), v.sum.codingDay, p[3]]];
      pair.forEach(([l, val, ink], i) => {
        const x = X + i * (HALF + GAP);
        tile(g, x, y, HALF, h2, ink.fill);
        label(g, l, x + PAD, y + PAD, ink.soft);
        value(g, val, x + PAD, y + 34, ink.ink, HALF - 2 * PAD, [20, 16, 12]).draw(g);
      });
      y += h2 + GAP;
      // Languages: one bar split by share, the top three named under it.
      const h3 = 60;
      tile(g, X, y, WW, h3, TILE);
      label(g, tr("Languages", "Linguagens"), X + PAD, y + PAD, MUTED);
      const cols = [acc, mix(acc, BG, 0.45), CREAM, MUTED, BORDER];
      let at = X + PAD;
      const bW = WW - 2 * PAD;
      v.langs.forEach((l, i) => {
        const w = (bW * l.pct) / 100;
        rect(g, at, y + 30, w, 8, cols[i] ?? MUTED);
        at += w;
      });
      if (!v.langs.length) rect(g, X + PAD, y + 30, bW, 8, BORDER);
      let lx = X + PAD;
      v.langs.slice(0, 3).forEach((l, i) => {
        const w = widthOf(l.name, 12) + 11;
        if (lx + w > X + WW - PAD) return;
        rect(g, lx, y + 45, 7, 7, cols[i] ?? MUTED);
        label(g, l.name, lx + 11, y + 44, CREAM);
        lx += w + 12;
      });
      y += h3 + GAP;
      // The title the total earned.
      tile(g, X, y, WW, 32, TILE);
      label(g, tr("Title", "Título"), X + PAD, y + 10, MUTED);
      text(titleOf(v), 12, CREAM, { top: y + 10, right: X + WW - PAD }, "bold").draw(g);
      y += 32 + GAP + 2;
      yearGraph(g, v, y, acc);
      foot(g, acc);
    },
  };
}

// Wraps a line into at most `max` lines that fit `room`.
// ─── 1. Tiles: the year at a glance, always the first card ──

function tiles(): Card {
  return {
    id: "end-tiles",
    get name() { return tr("Tiles", "Blocos"); },
    draw(g, { v, img, acc }) {
      dots(g);
      const TX = 20, TW = W - 40, half = (TW - GAP) / 2, P = 14;
      const AV = 52, hy = 75;
      pixFace(g, img, TX, hy, AV);
      const hn = value(g, "@" + v.login, TX + AV + 14, hy + 8, CREAM, TW - AV - 14, [20, 16, 12]);
      hn.draw(g);
      // The status badge when there is one worth posting, else the year.
      if (status(v)) badge(g, v, TX + AV + 14, hn.bottom + 6, TX + TW, acc);
      else text(`${v.year} Wrapped`, 12, acc, { top: hn.bottom + 10, left: TX + AV + 14 }).draw(g);
      let y = hy + AV + 16;
      const small = (x: number, yy: number, w: number, h: number, fill: string, l: string, val: string, ink: string, soft: string) => {
        tile(g, x, yy, w, h, fill);
        label(g, l, x + P, yy + P, soft);
        value(g, val, x + P, yy + Math.max(32, h - P - 16), ink, w - 2 * P, [16, 12]).draw(g);
      };
      {
        const w1 = 196, w2 = TW - w1 - GAP, h1 = 108;
        tile(g, TX, y, w1, h1, acc);
        label(g, tr("Contributions", "Contribuições"), TX + P, y + P, BG);
        value(g, fmt(v.total), TX + P, y + 36, BG, w1 - 2 * P, [40, 32, 28, 24]).draw(g);
        const max = Math.max(1, ...v.months), bw = (w1 - 2 * P - 11 * 3) / 12;
        v.months.forEach((m, i) => {
          const h = Math.max(2, (m / max) * 22);
          rect(g, TX + P + i * (bw + 3), y + h1 - P - h, bw, h, i === v.bestMonth && m > 0 ? BG : mix(acc, BG, 0.4));
        });
        const x2 = TX + w1 + GAP;
        tile(g, x2, y, w2, h1, TILE);
        label(g, tr("Streak", "Sequência"), x2 + P, y + P, MUTED);
        const st = value(g, String(v.streak?.n ?? 0), x2 + P, y + 36, acc, w2 - 2 * P, [40, 32, 28, 24]);
        st.draw(g);
        label(g, (v.streak?.n ?? 0) === 1 ? tr("day", "dia") : tr("days", "dias"), x2 + P, st.bottom + 8, CREAM);
        label(g, tr("in a row", "seguidos"), x2 + P, st.bottom + 22, CREAM);
        y += h1 + GAP;
      }
      small(TX, y, half, 64, CREAM, tr("Best month", "Melhor mês"), v.sum.bestMonth, BG, "#6a6456");
      small(TX + half + GAP, y, half, 64, TILE, tr("Coding day", "Dia favorito"), v.sum.codingDay, CREAM, MUTED);
      y += 64 + GAP;
      tile(g, TX, y, TW, 48, TILE);
      label(g, tr("Language", "Linguagem"), TX + P, y + P, MUTED);
      const top = v.langs[0];
      if (top) {
        const t = text(String(top.pct), 12, CREAM, { top: y + P, right: TX + TW - P - 10 });
        t.draw(g);
        pctSign(g, t.right + 3, y + P + 9, 1.4, CREAM);
        text(cut(top.name, 12, TW - 2 * P - 140), 12, CREAM, { top: y + P, right: t.left - 8 }).draw(g);
      }
      const shades = [acc, mix(acc, BG, 0.5), CREAM];
      let at = TX + P;
      v.langs.forEach((l, i) => { const w = ((TW - 2 * P) * l.pct) / 100; rect(g, at, y + 30, w, 8, shades[i] ?? CREAM); at += w; });
      if (!v.langs.length) rect(g, TX + P, y + 30, TW - 2 * P, 8, BORDER);
      y += 48 + GAP;
      small(TX, y, half, 56, TILE, tr("Top repo", "Repo top"), v.sum.topRepo, CREAM, MUTED);
      small(TX + half + GAP, y, half, 56, TILE, tr("Active days", "Dias ativos"), fmt(v.activeDays), CREAM, MUTED);
      y += 56 + GAP;
      yearGraph(g, v, y, acc, TX, TW);
      foot(g, acc);
    },
  };
}

// ─── 5. The challenge: your year on one side, an empty slot on the other ──

export function challenge(): Card {
  return {
    id: "end-challenge",
    get name() { return tr("Challenge", "Desafio"); },
    draw(g, { v, img, acc }) {
      dots(g);
      const hero = tr(`Beat my ${v.year}?`, `Bate meu ${v.year}?`);
      text(hero, fitIn(hero, MAXW_C, [32, 28, 24, 20], "bold"), CREAM, { top: 96 }, "bold").draw(g);
      const y = 150, h = 316, cw = HALF;
      // Mine.
      tile(g, X, y, cw, h, acc);
      pixFace(g, img, X + cw / 2 - 32, y + 16, 64);
      text(cut("@" + v.login, 12, cw - 16), 12, BG, { top: y + 92, cx: X + cw / 2 }).draw(g);
      // Yours: the same rows, empty.
      const x2 = X + cw + GAP;
      tile(g, x2, y, cw, h, TILE);
      rect(g, x2 + cw / 2 - 32, y + 16, 64, 64, "#232329");
      text("?", 32, MUTED, { top: y + 32, cx: x2 + cw / 2 }, "bold").draw(g);
      text(tr("@you", "@você"), 12, MUTED, { top: y + 92, cx: x2 + cw / 2 }).draw(g);
      const rows: [string, string][] = [
        [tr("Contributions", "Contribuições"), fmt(v.total)],
        [tr("Streak", "Sequência"), tr(`${v.streak?.n ?? 0} days`, `${v.streak?.n ?? 0} dias`)],
        [tr("Best month", "Melhor mês"), MONTH_SHORT[v.bestMonth] ?? "-"],
        [tr("Active days", "Dias ativos"), fmt(v.activeDays)],
      ];
      rows.forEach(([l, val], i) => {
        const ry = y + 124 + i * 46;
        text(l, 12, mix(acc, BG, 0.55), { top: ry, cx: X + cw / 2 }).draw(g);
        text(val, fitIn(val, cw - 16, [20, 16, 12], "bold"), BG, { top: ry + 18, cx: X + cw / 2 }, "bold").draw(g);
        text(l, 12, MUTED, { top: ry, cx: x2 + cw / 2 }).draw(g);
        text("?", 20, CREAM, { top: ry + 18, cx: x2 + cw / 2 }, "bold").draw(g);
      });
      foot(g, acc);
    },
  };
}
const MAXW_C = W - 80;

function code(): Card {
  return {
    id: "end-code",
    get name() { return tr("My code", "Meu código"); },
    draw(g, { v, img, acc }) {
      dots(g);
      const p = palette(acc);
      let y = header(g, v, img, tr("My code", "Meu código"), p);
      const top = v.repos[0];
      const h1 = 112;
      tile(g, X, y, WW, h1, p[0].fill);
      label(g, tr("Repo of the year", "Repo do ano"), X + PAD, y + PAD, p[0].soft);
      value(g, top?.name ?? "-", X + PAD, y + 36, p[0].ink, WW - 2 * PAD, [32, 28, 24, 20, 16, 12]).draw(g);
      if (top) label(g, tr(`${fmt(top.n)} contributions`, `${fmt(top.n)} contribuições`), X + PAD, y + h1 - PAD - 9, p[0].ink);
      y += h1 + GAP;
      const rest = v.repos.slice(1, 5);
      if (rest.length) {
        const h2 = 30 + rest.length * 18;
        tile(g, X, y, WW, h2, TILE);
        label(g, tr("Also shipped", "Também entreguei"), X + PAD, y + PAD, MUTED);
        const max = Math.max(1, ...rest.map((r) => r.n));
        rest.forEach((r, i) => {
          const ry = y + 32 + i * 18, n = fmt(r.n), nw = widthOf(n, 12);
          label(g, cut(r.name, 12, 150), X + PAD, ry, CREAM);
          text(n, 12, CREAM, { top: ry, right: X + WW - PAD }).draw(g);
          const bx = X + PAD + 160, room = WW - 2 * PAD - 160 - nw - 8;
          rect(g, bx, ry + 2, Math.max(2, (room * r.n) / max), 6, mix(acc, BG, 0.4));
        });
        y += h2 + GAP;
      }
      const lang = v.langs[0], born = v.x?.born ?? [];
      const cells: [string, string, number | null][] = [[tr("Language", "Linguagem"), lang?.name ?? "-", null], [tr("New repos", "Repos novos"), String(born.length), null]];
      cells.forEach(([l, val, pct], i) => {
        const xx = X + i * (HALF + GAP);
        tile(g, xx, y, HALF, 64, TILE);
        label(g, l, xx + PAD, y + PAD, MUTED);
        const t = value(g, val, xx + PAD, y + 34, CREAM, HALF - 2 * PAD - (pct != null ? 40 : 0), [20, 16, 12]);
        t.draw(g);
        if (pct != null) {
          const q = text(String(pct), 12, acc, { top: y + 34, left: t.right + 8 });
          q.draw(g);
          pctSign(g, q.right + 3, y + 34 + 9, 1.4, acc);
        }
      });
      y += 64 + GAP;
      yearGraph(g, v, y, acc);
      foot(g, acc);
    },
  };
}

// Identity: your face and the dev type the year gave you, with its joke.
export function templates(v: View | null): Card[] {
  if (!v) return [];
  return [tiles(), ...(weak(v) ? [] : [overview()]), ...(v.repos.length ? [code()] : [])];
}
