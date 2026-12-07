import { TOP, BG, CREAM, LIME, LV, MUTED, PX, TEXT_EDGE, W, clamp, cutTo, fmt, label, mix, outBack, outCubic, place, rnd, setSeed, textEl, tr, wpx, type El, type G } from "../core";
import type { StoryDef } from "../story";
import type { View } from "../view";
import { fitLines, ownFace } from "./helpers-c";
import { ambient } from "../scene";
import { riser } from "../sound";

// The dev's card, the climax before the summary. A tease over a deck of sealed cards
// ("N devs coded in Git City this year. Only one card has your face."), then the card rises and
// flips. Front: the dev's days of the year as the art with the face over them, @login, the dev
// type as the hero, Top X% and contributions, a lime spine. Back: the Git City logo.

const MAXW = W - 2 * TEXT_EDGE;
const BODY = "#101015", RULE = "#2a2a32", EMPTY = "#1c1c22";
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
/** A stepped (pixel) circle as the current clip path. */
const clipCircle = (g: G, cx: number, cy: number, r: number) => {
  const S = PX.S;
  g.beginPath();
  for (let dy = -r; dy < r; dy += 2) {
    const half = Math.round(Math.sqrt(Math.max(0, r * r - (dy + 1) * (dy + 1))) / 2) * 2;
    g.rect((cx - half) * S, (cy + dy) * S, half * 2 * S, 2 * S);
  }
  g.clip();
};
const disc = (g: G, cx: number, cy: number, r: number, c: string, a = 1) => {
  for (let dy = -r; dy < r; dy += 2) {
    const half = Math.round(Math.sqrt(Math.max(0, r * r - (dy + 1) * (dy + 1))) / 2) * 2;
    rect(g, cx - half, cy + dy, half * 2, 2, c, a);
  }
};
// The pixel fonts have no "%". Silkscreen's digits are 5 font pixels tall, so this draws one on
// that same 5x5 grid, right after the digits of `num`: same cell, same top, same baseline.
const PCT = ["11001", "11010", "00100", "01011", "10011"];
const pctMark = (g: G, num: El, c: string) => {
  const cell = Math.min(...num.px.map((q) => q.s));
  const top = Math.min(...num.px.map((q) => q.y));
  const bot = Math.max(...num.px.map((q) => q.y + q.s));
  const right = Math.max(...num.px.map((q) => q.x + q.s));
  const n = Math.max(1, Math.round((bot - top) / cell));
  g.fillStyle = c;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++)
      if (PCT[Math.floor((j * 5) / n)][Math.floor((i * 5) / n)] === "1") g.fillRect(right + cell + i * cell, top + j * cell, cell, cell);
};
const twinkle = (g: G, x: number, y: number, k: number, c = CREAM) => {
  if (k <= 0.05) return;
  const r = k > 0.7 ? 4 : k > 0.4 ? 3 : 2;
  rect(g, x - r, y, r * 2 + 1, 1, c, Math.min(1, k));
  rect(g, x, y - r, 1, r * 2 + 1, c, Math.min(1, k));
  if (r > 2) rect(g, x - 1, y - 1, 3, 3, c, Math.min(1, k));
};

// ─── Geometry ─────────────────────────────────────────────────

const CW = 248, CH = 352, CX = (W - CW) / 2, CY = 112;
const F = 6, SW = 28;
const BX = CX + F, BW = CW - 2 * F - SW;
const X0 = CX + F + 12, X1 = CX + CW - F - SW - 10, IW = X1 - X0;
const SPX = CX + CW - F - SW;
const DIV = CY + CH - F - 66;

/** One soft shine across the card, k 0→1. */
const shine = (g: G, k: number) => {
  if (k <= 0 || k >= 1) return;
  const S = PX.S;
  g.save();
  g.beginPath();
  g.rect(CX * S, CY * S, CW * S, CH * S);
  g.clip();
  const x = CX - 90 + (CW + 180) * k;
  for (let y = 0; y < CH; y += 4) rect(g, x + y * 0.3 - CH * 0.15, CY + y, 30, 4, "#ffffff", 0.07);
  g.restore();
};

/** Frame and spine: solid lime, the words in dark ink, read top to bottom. */
function shell(v: View, acc = LIME) {
  const sp1 = place(textEl("GIT CITY", 8, 0, BG, { font: "bold" }), { left: 0, top: 0 });
  const sp2 = place(textEl(`${v.year} WRAPPED`, 12, 0, BG, { font: "bold" }), { left: 0, top: 0 });
  const sp3 = place(textEl(v.resident ? `No. ${String(v.resident.no).padStart(5, "0")}` : v.login.slice(0, 10).toUpperCase(), 8, 0, BG, { font: "bold" }), { left: 0, top: 0 });
  const spine = (g: G, el: El, y: number) => {
    const S = PX.S;
    g.save();
    g.translate((SPX + SW / 2 + el.box.h / S / 2) * S, y * S);
    g.rotate(Math.PI / 2);
    g.translate(-el.box.x, -el.box.y);
    el.real(g);
    g.restore();
  };
  return (g: G) => {
    rect(g, CX, CY, CW, CH, acc);
    rect(g, BX, CY + F, BW, CH - 2 * F, BODY);
    rect(g, SPX, CY + F, 2, CH - 2 * F, mix(acc, BG, 0.3));
    spine(g, sp1, CY + F + 10);
    spine(g, sp2, CY + CH / 2 - wpx(sp2) / 2);
    spine(g, sp3, CY + CH - F - 10 - wpx(sp3));
  };
}

/** The days grid in the art window above `artBottom`, Jan 1 top left. */
function grid(v: View, artBottom: number) {
  const AY = CY + F + 8, AH = artBottom - AY - 8;
  const n = Math.max(1, v.levels.length);
  let p = 12;
  while (p > 5 && Math.ceil(n / Math.floor((BW - 12) / p)) * p > AH) p--;
  const cols = Math.floor((BW - 12) / p), rows = Math.ceil(n / cols);
  const gx = BX + Math.round((BW - cols * p) / 2), gy = AY + Math.round((AH - rows * p) / 2);
  return {
    cy: AY + AH / 2,
    /** lit: how many days (from Jan 1) show their level; the rest stay empty squares. */
    draw(g: G, lit: number) {
      v.levels.forEach((lv, d) => {
        const c = d % cols, r = Math.floor(d / cols);
        rect(g, gx + c * p, gy + r * p, p - 2, p - 2, d < lit && lv > 0 ? LV[lv] : EMPTY);
      });
    },
  };
}

/** The front, its pieces placed now. reveal = seconds since it turned face up. */
export function front(v: View, img: HTMLImageElement, acc = LIME) {
  // The hero is who the dev was this year (the type); @login is the small owner line above it.
  const ty = v.x?.type ?? null;
  const hero = ty ? tr(ty.name.en, ty.name.pt) : "@" + v.login;
  const nl = fitLines(hero.toUpperCase(), IW, [[28, 1], [24, 1], [24, 2], [20, 2], [16, 2]], "bold");
  const owner = ty ? textEl("@" + cutTo(v.login, 12, IW), 12, 0, acc) : null;
  const nameH = nl.lines.length * nl.size + (nl.lines.length - 1) * 8;
  const ownH = owner ? 12 + 10 : 0;
  const nameTop = DIV - 18 - nameH;
  if (owner) place(owner, { left: X0, top: nameTop - ownH });
  const name = nl.lines.map((l, i) => place(textEl(l, nl.size, 0, CREAM, { font: "bold" }), { left: X0, top: nameTop + i * (nl.size + 8) }));
  const type = owner ? [owner] : [];
  const topOfText = nameTop - ownH;
  // Two status numbers: how high, and where in the city.
  const a = v.topPercent != null
    ? { k: "TOP", v: String(v.topPercent), pct: true }
    : v.resident
      ? { k: tr("RESIDENT #", "MORADOR #"), v: fmt(v.resident.no), pct: false }
      : { k: tr("DAYS ON", "DIAS ATIVO"), v: fmt(v.activeDays), pct: false };
    const b = { k: tr("CONTRIBUTIONS", "CONTRIBUIÇÕES"), v: fmt(v.total) };
  const COL = X0 + Math.round(IW * 0.5);
  const ak = place(textEl(a.k, 8, 0, MUTED), { left: X0, top: DIV + 12 });
  // Both numbers shrink to fit their own column (a 5-digit resident number ran into the
  // contributions) and share one size, so they sit on one baseline.
  const fits = (str: string, room: number, z: number) => wpx(textEl(str, z, 0, CREAM, { font: "bold" })) <= room;
  const aRoom = COL - X0 - 10 - (a.pct ? 12 : 0), bRoom = X1 - COL;
  const ns = [24, 20, 16, 12].find((z) => fits(a.v, aRoom, z) && fits(b.v, bRoom, z)) ?? 12;
  const av = place(textEl(cutTo(a.v, ns, aRoom, "bold"), ns, 0, CREAM, { font: "bold" }), { left: X0, top: DIV + 26 + (24 - ns) });
  const bk = place(textEl(b.k, 8, 0, MUTED), { left: COL, top: DIV + 12 });
  const bv = place(textEl(cutTo(b.v, ns, bRoom, "bold"), ns, 0, CREAM, { font: "bold" }), { left: COL, top: DIV + 26 + (24 - ns) });
  const artBottom = topOfText - 16;
  const art = grid(v, artBottom);
  const r = Math.max(30, Math.min(60, Math.round((artBottom - CY - F - 8) / 2) - 14));
  const fcx = BX + BW / 2, fcy = art.cy;
  const face = ownFace(img, fcx - r, fcy - r, r * 2);
  const frame = shell(v, acc);
  return (g: G, reveal: number) => {
    frame(g);
    // The days light up once, Jan 1 to today, as the card turns face up.
    art.draw(g, v.levels.length * clamp(reveal / 0.9));
    rect(g, BX, artBottom, BW, 2, RULE);
    disc(g, fcx, fcy, r + 8, BODY);
    disc(g, fcx, fcy, r + 4, acc);
    disc(g, fcx, fcy, r + 2, BODY);
    g.save();
    clipCircle(g, fcx, fcy, r);
    face.real(g);
    g.restore();
    name.forEach((e) => e.real(g));
    type.forEach((e) => e.real(g));
    rect(g, X0, DIV, IW, 2, RULE);
    ak.real(g);
    av.real(g);
    if (a.pct) pctMark(g, av, CREAM);
    bk.real(g);
    bv.real(g);
    shine(g, (reveal - 0.9) / 0.9);
  };
}

// ─── Backs ────────────────────────────────────────────────────

type Back = (v: View) => (g: G, t: number) => void;

/** The Git City logo, GIT over CITY, centred on the card body at cy. */
const logo = (cy: number, size: number) => [
  place(textEl("GIT", size, 0, CREAM, { font: "bold" }), { cx: BX + BW / 2, top: cy - size - 4 }),
  place(textEl("CITY", size, 0, LIME, { font: "bold" }), { cx: BX + BW / 2, top: cy + 4 }),
];

/** The back: the Git City logo on the dark card, corner marks, the year under it. */
const logoBack: Back = (v) => {
  const frame = shell(v);
  const L = logo(CY + CH / 2 - 8, 32);
  const yr = place(textEl(`${v.year} WRAPPED`, 8, 0, MUTED), { cx: BX + BW / 2, top: CY + CH / 2 + 50 });
  const corners: [number, number, number, number][] = [
    [BX + 14, CY + F + 14, 1, 1], [BX + BW - 14, CY + F + 14, -1, 1],
    [BX + 14, CY + CH - F - 14, 1, -1], [BX + BW - 14, CY + CH - F - 14, -1, -1],
  ];
  return (g) => {
    frame(g);
    for (const [x, y, dx, dy] of corners) {
      rect(g, dx > 0 ? x : x - 14, dy > 0 ? y : y - 2, 14, 2, RULE);
      rect(g, dx > 0 ? x : x - 2, dy > 0 ? y : y - 14, 2, 14, RULE);
    }
    L.forEach((e) => e.real(g));
    yr.real(g);
  };
};

// ─── Stories ──────────────────────────────────────────────────

const hookText = (v: View) => {
  const n = v.rank?.of;
  const line = n
    ? tr(`${fmt(n)} devs coded in Git City this year.`, `${fmt(n)} devs codaram na Git City esse ano.`)
    : tr("Every dev in Git City got a card this year.", "Todo dev da Git City ganhou uma carta esse ano.");
  const hf = fitLines(line, MAXW, [[20, 3], [16, 3]], "bold");
  const h = hf.lines.map((l, i) => label(l, hf.size, CREAM, { top: TOP + i * (hf.size + 8), font: "bold" }));
  const sub = label(tr("Only one card has your face.", "Só uma carta tem a sua cara."), 12, LIME, { top: h[h.length - 1].bottom + 14 });
  return { h, sub };
};

/** The deck: sealed cards in a pile, the top one shuffling. */
function deck(back: (g: G, t: number) => void) {
  return (g: G, t: number, a: number) => {
    const S = PX.S;
    for (let i = 4; i >= 0; i--) {
      const sh = i === 0 ? Math.max(0, Math.sin(t * 2.4)) * 14 : 0;
      g.save();
      g.globalAlpha = a;
      g.translate((i * 3 + (i % 2 ? -sh : sh)) * S, i * 4 * S);
      if (i > 0) {
        rect(g, CX, CY, CW, CH, "#5a6a1e", a);
        rect(g, CX + F, CY + F, CW - 2 * F, CH - 2 * F, BODY, a);
      } else back(g, t);
      g.restore();
    }
  };
}
/** Draws at 62% size, dy units lower: the deck's place under the hook's words. */
const small = (g: G, dy: number, f: () => void) => {
  const S = PX.S;
  g.save();
  g.translate(0, dy * S);
  g.translate((W / 2) * S, (CY + CH / 2) * S);
  g.scale(0.62, 0.62);
  g.translate((-W / 2) * S, -(CY + CH / 2) * S);
  f();
  g.restore();
};

// The hook's lines from HOOK0 (one every HOOK_STEP), its sub at HOOK_SUB; the deck slides up from DECK_IN.
const HOOK0 = 0.1, HOOK_STEP = 0.15, HOOK_SUB = 0.9, DECK_IN = 0.3, DECK_D = 0.6;

function hookFor(backOf: Back): StoryDef {
  return {
    id: "card-hook",
    make({ v }) {
      const T = hookText(v);
      const amb = ambient(51, 20);
      const dk = deck(backOf(v));
      return {
        end: 2.6,
        // The music goes behind a wall (the card opens it), the deck shuffles in.
        cues: [{ at: 0, sfx: "muffle", dur: 0.6 }, { at: DECK_IN, sfx: "shuffle", gain: 0.7 }],
        draw(g, t) {
          amb(g, t, -6);
          T.h.forEach((e, i) => fade(g, e, clamp((t - HOOK0 - i * HOOK_STEP) / 0.3)));
          fade(g, T.sub, clamp((t - HOOK_SUB) / 0.3));
          const k = outCubic(clamp((t - DECK_IN) / DECK_D));
          small(g, (1 - k) * 200 + 70, () => dk(g, t, k));
        },
      };
    },
  };
}

function cardFor(backOf: Back): StoryDef {
  return {
    id: "dev-card",
    continues: true,
    make({ v, img }) {
      const draw = front(v, img);
      const back = backOf(v);
      const dk = deck(back);
      const amb = ambient(51, 20);
      const T = hookText(v);
      const head = label(tr(`Your ${v.year} card`, `Sua carta de ${v.year}`), 12, MUTED, { top: CY - 26 });
      const line = v.x ? fitLines(tr(v.x.type.line.en, v.x.type.line.pt), MAXW, [[12, 2], [8, 3]], "bold") : null;
      const joke = line ? line.lines.map((l, i) => label(l, line.size, CREAM, { top: CY + CH + 22 + i * (line.size + 10), font: "bold" })) : [];
      setSeed(11);
      const sparks = Array.from({ length: 10 }, () => ({ x: CX - 22 + rnd() * (CW + 44), y: CY - 16 + rnd() * (CH + 32) }));
      const RISE = 0.3, FLIP = 1.5, FD = 0.5, UP = FLIP + FD / 2;
      // The card rises over RISE_D; after the flip the label at HEAD_AT, the joke from JOKE_AT.
      const RISE_D = 0.7, HEAD_AT = FLIP + FD, JOKE_AT = FLIP + FD + 0.6;
      return {
        end: FLIP + FD + 1.8,
        // The Wrapped's biggest hit: a riser as the card rises, the flip, and on the frame it turns
        // face up the music opens with the impact and a sub under it.
        cues: [
          riser(UP, UP - RISE, 0.7),
          { at: FLIP, sfx: "cardflip", gain: 0.8 },
          { at: UP, sfx: "open" },
          { at: UP, sfx: "impact", duck: true },
          { at: UP, sfx: "sub" },
        ],
        draw(g, t) {
          const S = PX.S;
          amb(g, t, -6);
          // The hook leaves: words fade, the other cards drop away.
          const out = 1 - clamp(t / 0.35);
          T.h.forEach((e) => fade(g, e, out));
          fade(g, T.sub, out);
          if (out > 0) small(g, 70 + (1 - out) * 120, () => dk(g, t + 2.6, out));
          // The top card rises to full size face down, then flips.
          const r = outBack(clamp((t - RISE) / RISE_D));
          if (r <= 0) return;
          const sc = 0.62 + 0.38 * r;
          const f = clamp((t - FLIP) / FD);
          const sx = Math.abs(Math.cos(f * Math.PI));
          g.save();
          g.translate((W / 2) * S, (CY + CH / 2 + (1 - r) * 70) * S);
          g.scale(sc * Math.max(0.02, sx), sc);
          g.translate((-W / 2) * S, -(CY + CH / 2) * S);
          rect(g, CX + 4, CY + 6, CW, CH, "#000000", 0.4);
          if (f < 0.5) back(g, t);
          else draw(g, t - UP);
          g.restore();
          // One burst of sparkles as it turns over, then still.
          const burst = clamp((t - FLIP - FD) / 0.7);
          if (burst > 0 && burst < 1) sparks.forEach((p, i) => twinkle(g, Math.round(p.x), Math.round(p.y), (1 - burst) * (i % 2 ? 1 : 0.6)));
          fade(g, head, clamp((t - HEAD_AT) / 0.3));
          joke.forEach((e, i) => fade(g, e, clamp((t - JOKE_AT - i * 0.15) / 0.3)));
        },
      };
    },
  };
}

export const cardHook = hookFor(logoBack);
export const devCard = cardFor(logoBack);
