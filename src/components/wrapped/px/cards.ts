import {
  BG, BORDER, C, CREAM, DIM, H, L, MARGIN, MONTH_SHORT, MUTED, PX, R, SAFE_B, SAFE_T, W,
  cutTo, fitTo, fmt, mix, place, ramp, textEl, towerAt, tr, duelLine, valueEl, wpx, type G,
} from "./core";
import { drawBayMap, placeName, type BayMap } from "./bay-map";
import { WD_PLURAL, WD_SHORT, type View } from "./view";
import { compact } from "@/lib/wrapped-shared";

// The share cards (approved 2026-12-02). Each is drawn in story units (360x640, text inside
// y 83–527); the 4:5 format draws the same content with a plain margin around it.

export const URL = "thegitcity.com/wrapped";
export const ACCENTS: [string, string][] = [["Lime", "#c8e64a"], ["Cream", CREAM], ["Sky", "#5ec8f0"], ["Pink", "#f27ab8"], ["Orange", "#f59a3c"]];

export interface CardCtx {
  v: View;
  img: CanvasImageSource;
  acc: string;
  map: BayMap | null;
}
export interface Card {
  id: string;
  name: string;
  bg?: (acc: string) => string;
  /** Resolves when the images the card draws (other people's avatars) have loaded. */
  ready?: Promise<unknown>;
  draw: (g: G, c: CardCtx) => void;
}

export const FORMATS = [
  { id: "story", name: "Stories", w: W, h: H, dx: 0, dy: 0 },
  { id: "post", name: "Feed", w: 400, h: 500, dx: 20, dy: 28 - SAFE_T },
] as const;
export type FormatId = (typeof FORMATS)[number]["id"];

const TILE = "#18181c";
const FAINT = "#6a6456";

// Every card ends with the same one-line footer: where to make your own.
export function foot(g: G, acc: string, { link = CREAM, mark = acc }: { link?: string; mark?: string } = {}) {
  const S = PX.S;
  const u = textEl(URL, 12, 0, link);
  const x0 = (W - 16 - wpx(u)) / 2;
  place(u, { left: x0 + 16, top: SAFE_B - 14 });
  g.fillStyle = mark;
  g.fillRect(x0 * S, (SAFE_B - 14) * S, 8 * S, 8 * S);
  u.real(g);
}

function photo(g: G, img: CanvasImageSource, x: number, y: number, size: number, smooth = true) {
  const S = PX.S;
  g.imageSmoothingEnabled = smooth;
  g.drawImage(img, x * S, y * S, size * S, size * S);
  g.imageSmoothingEnabled = true;
}

function header(g: G, v: View, img: CanvasImageSource, top: number) {
  const S = PX.S;
  const nm = place(textEl("@" + v.login, 12, 0, MUTED), { left: 0, cy: top + 12 });
  const nw = Math.min(wpx(nm), W - 2 * MARGIN - 32);
  const x0 = (W - (24 + 8 + nw)) / 2;
  photo(g, img, x0, top, 24);
  g.save();
  g.translate((x0 + 32) * S, 0);
  nm.real(g);
  g.restore();
}

const summaryRows = (v: View): [string, string][] => [
  [tr("Best month", "Melhor mês"), v.sum.bestMonth], [tr("Top repo", "Repo top"), v.sum.topRepo],
  [tr("Language", "Linguagem"), v.sum.language], [tr("Streak", "Sequência"), v.sum.streak],
  [tr("Coding day", "Dia favorito"), v.sum.codingDay], [tr("Active days", "Dias ativos"), v.sum.activeDays],
];

const tiles: Card = {
  id: "tiles",
  get name() { return tr("Tiles", "Blocos"); },
  draw(g, { v, img, acc }) {
    const S = PX.S;
    const X = 20, WW = W - 40, GAP = 8, PAD = 14;
    const tile = (x: number, y: number, w: number, h: number, fill: string) => {
      g.fillStyle = fill;
      g.fillRect(x * S, y * S, w * S, h * S);
      if (fill === TILE) {
        g.strokeStyle = BORDER;
        g.lineWidth = 2 * S;
        g.strokeRect((x + 1) * S, (y + 1) * S, (w - 2) * S, (h - 2) * S);
      }
    };
    const AV = 52, hy = SAFE_T - 8;
    photo(g, img, X, hy, AV, false);
    const handle = "@" + v.login;
    const hn = L(handle, fitTo(handle, WW - AV - 14, 20), CREAM, X + AV + 14, hy + 8);
    hn.real(g);
    L(`${v.year} Wrapped`, 12, acc, X + AV + 14, hn.bottom + 10).real(g);
    let y = hy + AV + 16;
    const w1 = 196, w2 = WW - w1 - GAP, h1 = 120;
    tile(X, y, w1, h1, acc);
    L(tr("Contributions", "Contribuições"), 12, BG, X + PAD, y + PAD).real(g);
    L(fmt(v.total), fitTo(fmt(v.total), w1 - 2 * PAD, 40), BG, X + PAD, y + 36).real(g);
    const max = Math.max(1, ...v.months), bw = (w1 - 2 * PAD - 11 * 3) / 12;
    v.months.forEach((m, i) => {
      const h = Math.max(2, (m / max) * 30);
      g.fillStyle = i === v.bestMonth && m > 0 ? BG : mix(acc, BG, 0.4);
      g.fillRect((X + PAD + i * (bw + 3)) * S, (y + h1 - PAD - h) * S, bw * S, h * S);
    });
    const x2 = X + w1 + GAP;
    tile(x2, y, w2, h1, TILE);
    L(tr("Streak", "Sequência"), 12, MUTED, x2 + PAD, y + PAD).real(g);
    const sn = String(v.streak?.n ?? 0);
    const st = L(sn, fitTo(sn, w2 - 2 * PAD, 40), acc, x2 + PAD, y + 36);
    st.real(g);
    const one = (v.streak?.n ?? 0) === 1;
    L(one ? tr("day", "dia") : tr("days", "dias"), 12, CREAM, x2 + PAD, st.bottom + 12).real(g);
    L(tr("in a row", "seguidos"), 12, CREAM, x2 + PAD, st.bottom + 28).real(g);
    y += h1 + GAP;
    const half = (WW - GAP) / 2;
    const cell = (x: number, yy: number, h: number, fill: string, lab: string, val: string, ink: string, sub: string) => {
      tile(x, yy, half, h, fill);
      L(lab, 12, sub, x + PAD, yy + PAD).real(g);
      const vs = h < 70 ? 16 : 20;
      const size = Math.min(vs, fitTo(val, half - 2 * PAD, vs));
      const shown = size < 12 ? cutTo(val, 12, half - 2 * PAD) : val;
      place(textEl(shown, Math.max(12, size), 0, ink), { left: x + PAD, bottom: yy + h - PAD }).real(g);
    };
    cell(X, y, 72, CREAM, tr("Best month", "Melhor mês"), v.sum.bestMonth, BG, FAINT);
    cell(X + half + GAP, y, 72, TILE, tr("Coding day", "Dia favorito"), v.sum.codingDay, CREAM, MUTED);
    y += 72 + GAP;
    tile(X, y, WW, 60, TILE);
    const lab = L(tr("Language", "Linguagem"), 12, MUTED, X + PAD, y + PAD);
    lab.real(g);
    const top = v.langs[0];
    if (top) {
      const room = WW - 2 * PAD - wpx(lab) - 16;
      const legend = `${top.name} ${top.pct}%`;
      R(wpx(textEl(legend, 12, 0, CREAM)) <= room ? legend : cutTo(top.name, 12, room), 12, CREAM, X + WW - PAD, y + PAD).real(g);
    }
    const bx = X + PAD, bW = WW - 2 * PAD, by = y + 38;
    const shades = [acc, mix(acc, BG, 0.5), CREAM];
    let at = bx;
    v.langs.forEach((l, i) => {
      g.fillStyle = shades[i] ?? CREAM;
      const w = (bW * l.pct) / 100;
      g.fillRect(at * S, by * S, w * S, 8 * S);
      at += w;
    });
    if (!v.langs.length) {
      g.fillStyle = BORDER;
      g.fillRect(bx * S, by * S, bW * S, 8 * S);
    }
    y += 60 + GAP;
    cell(X, y, 64, TILE, tr("Top repo", "Repo top"), v.sum.topRepo, CREAM, MUTED);
    cell(X + half + GAP, y, 64, TILE, tr("Active days", "Dias ativos"), v.sum.activeDays, CREAM, MUTED);
    foot(g, acc);
  },
};

const summary: Card = {
  id: "summary",
  get name() { return tr("Summary", "Resumo"); },
  draw(g, { v, img, acc }) {
    header(g, v, img, SAFE_T + 10);
    const yr = C(`${v.year} Wrapped`, 20, CREAM, SAFE_T + 50);
    yr.real(g);
    const hero = C(fmt(v.total), Math.min(48, fitTo(fmt(v.total), W - 2 * MARGIN, 48)), acc, yr.bottom + 34);
    hero.real(g);
    const hl = C(tr("contributions", "contribuições"), 12, MUTED, hero.bottom + 12);
    hl.real(g);
    const COLW = (W - 2 * MARGIN - 16) / 2, GX = [MARGIN, MARGIN + COLW + 16], GY = hl.bottom + 40;
    summaryRows(v).forEach(([l, val], i) => {
      const x = GX[i % 2], y = GY + Math.floor(i / 2) * 52;
      L(l, 12, MUTED, x, y).real(g);
      place(valueEl(val, COLW), { left: x, top: y + 18 }).real(g);
    });
    foot(g, acc);
  },
};

const receipt: Card = {
  id: "receipt",
  get name() { return tr("Receipt", "Recibo"); },
  draw(g, { v, acc }) {
    const S = PX.S;
    const paper = mix(CREAM, acc, 0.12), ink = BG, PXL = 30, PW = W - 60, X1 = PXL + 18, X2 = PXL + PW - 18;
    const rows: [string, string][] = [
      [tr("Active days", "Dias ativos"), v.sum.activeDays], [tr("Best month", "Melhor mês"), v.sum.bestMonth],
      [tr("Best day", "Melhor dia"), v.bestDay ? `${v.bestDay.label} · ${fmt(v.bestDay.count)}` : "—"], [tr("Streak", "Sequência"), v.sum.streak],
      [tr("Top repo", "Repo top"), v.sum.topRepo], [tr("Language", "Linguagem"), v.sum.language], [tr("Coding day", "Dia favorito"), v.sum.codingDayOne],
    ];
    const top = SAFE_T - 4, bottom = SAFE_B - 40;
    g.fillStyle = paper;
    g.fillRect(PXL * S, top * S, PW * S, (bottom - top) * S);
    for (let x = PXL; x < PXL + PW; x += 10) {
      g.beginPath();
      g.moveTo(x * S, bottom * S);
      g.lineTo((x + 5) * S, (bottom + 6) * S);
      g.lineTo((x + 10) * S, bottom * S);
      g.fill();
    }
    const h1 = C("GIT CITY", 20, ink, top + 24);
    h1.real(g);
    const sub = `${v.year} Wrapped · @${v.login}`;
    const h2 = C(cutTo(sub, 12, X2 - X1), 12, FAINT, h1.bottom + 10);
    h2.real(g);
    const dash = (y: number) => {
      g.fillStyle = FAINT;
      for (let x = X1; x < X2; x += 8) g.fillRect(x * S, y * S, 4 * S, 2 * S);
    };
    dash(h2.bottom + 18);
    let y = h2.bottom + 36;
    rows.forEach(([l, val]) => {
      const le = L(l, 12, ink, X1, y);
      le.real(g);
      R(cutTo(val, 12, X2 - X1 - wpx(le) - 14), 12, ink, X2, y).real(g);
      y += 24;
    });
    dash(y + 2);
    const tl = L("TOTAL", 16, ink, X1, y + 22);
    tl.real(g);
    R(fmt(v.total), Math.min(24, fitTo(fmt(v.total), X2 - X1 - wpx(tl) - 16, 24)), ink, X2, y + 18).real(g);
    const by = y + 66, bw = (X2 - X1) / 365;
    v.levels.forEach((lv, d) => {
      if (!lv) return;
      g.fillStyle = ink;
      g.fillRect((X1 + d * bw) * S, (by + (4 - lv) * 6) * S, Math.max(0.6, bw) * S, (lv * 6 + 6) * S);
    });
    C(tr(`one bar per day of ${v.year}`, `uma barra por dia de ${v.year}`), 12, FAINT, by + 40).real(g);
    foot(g, acc);
  },
};

const calendar: Card = {
  id: "calendar",
  get name() { return tr("Calendar", "Calendário"); },
  draw(g, { v, acc }) {
    const S = PX.S;
    const Rr = ramp(acc);
    const t = C(tr(`${v.year}, day by day`, `${v.year}, dia a dia`), 16, CREAM, SAFE_T);
    t.real(g);
    const t2 = C(tr("contributions each month", "contribuições por mês"), 12, MUTED, t.bottom + 12);
    t2.real(g);
    const COLS = 3, CG = (W - 2 * MARGIN - COLS * 70) / (COLS - 1), P = 10, Y0 = t2.bottom + 26, BH = 90;
    for (let m = 0; m < 12; m++) {
      const bx = MARGIN + (m % COLS) * (70 + CG), by = Y0 + Math.floor(m / COLS) * BH, hot = m === v.bestMonth && v.total > 0;
      const ml = L(MONTH_SHORT[m], 12, hot ? acc : CREAM, bx, by);
      ml.real(g);
      // Big months shorten to "1.5K" so the number never runs into the month.
      const full = fmt(v.months[m]);
      const n = wpx(textEl(full, 12, 0, CREAM)) <= 70 - wpx(ml) - 8 ? full : compact(v.months[m]);
      R(n, 12, hot ? acc : MUTED, bx + 70, by).real(g);
      const first = new Date(Date.UTC(v.year, m, 1)).getUTCDay(), days = new Date(Date.UTC(v.year, m + 1, 0)).getUTCDate();
      const d0 = Math.round((Date.UTC(v.year, m, 1) - Date.UTC(v.year, 0, 1)) / 864e5);
      for (let d = 0; d < days; d++) {
        const k = first + d;
        g.fillStyle = Rr[v.levels[d0 + d] || 0];
        g.fillRect((bx + (k % 7) * P) * S, (by + 20 + Math.floor(k / 7) * P) * S, (P - 2) * S, (P - 2) * S);
      }
    }
    foot(g, acc);
  },
};

const resident: Card = {
  id: "resident",
  get name() { return tr("Resident", "Morador"); },
  draw(g, { v, img, acc }) {
    const S = PX.S;
    const X = 24, WW = W - 48, Y = SAFE_T, HH = 360;
    g.fillStyle = "#161618";
    g.fillRect(X * S, Y * S, WW * S, HH * S);
    g.fillStyle = acc;
    g.fillRect(X * S, Y * S, WW * S, 34 * S);
    L(tr("GIT CITY · RESIDENT", "GIT CITY · MORADOR"), 12, BG, X + 16, Y + 11).real(g);
    R(String(v.year), 12, BG, X + WW - 16, Y + 11).real(g);
    const AV = 112, ax = (W - AV) / 2, ay = Y + 62;
    g.fillStyle = BORDER;
    g.fillRect((ax - 4) * S, (ay - 4) * S, (AV + 8) * S, (AV + 8) * S);
    photo(g, img, ax, ay, AV, false);
    const handle = "@" + v.login;
    const nm = C(handle, fitTo(handle, WW - 40, 24), CREAM, ay + AV + 28);
    nm.real(g);
    const lb = C(tr("Resident no.", "Morador nº"), 12, MUTED, nm.bottom + 34);
    lb.real(g);
    const no = "#" + String(v.resident?.no ?? 0).padStart(5, "0");
    const rk = C(no, Math.min(48, fitTo(no, WW - 40, 48)), acc, lb.bottom + 14);
    rk.real(g);
    C(tr("since ", "desde ") + (v.resident?.since ?? ""), 12, MUTED, rk.bottom + 22).real(g);
    foot(g, acc);
  },
};

const duel: Card = {
  id: "duel",
  get name() { return tr("Duel", "Duelo"); },
  draw(g, { v, acc }) {
    const S = PX.S;
    const d = v.duel!;
    const va = v.week[d.a], vb = v.week[d.b];
    const win = WD_PLURAL[d.a];
    const w = C(win, fitTo(win, W - 2 * MARGIN, 48), acc, SAFE_T + 20);
    w.real(g);
    const s1 = C(duelLine(d.b, va - vb), 16, CREAM, w.bottom + 18);
    s1.real(g);
    const s2 = C(d.flips === 0 ? tr("and never lost the lead", "e nunca perderam a liderança") : d.flips === 1 ? tr("after 1 lead change", "depois de 1 virada") : tr(`after ${d.flips} lead changes`, `depois de ${d.flips} viradas`), 12, MUTED, s1.bottom + 20);
    s2.real(g);
    const ground = SAFE_B - 96, TOP = s2.bottom + 60, HT = ground - TOP, TW = 92;
    g.fillStyle = BORDER;
    g.fillRect(0, ground * S, W * S, 3 * S);
    const max = Math.max(1, va);
    ([[W / 2 - 66, va, acc, 0.75, d.a], [W / 2 + 66, vb, DIM, 0, d.b]] as const).forEach(([cx, val, c, lit, day], i) => {
      const h = Math.max(12, (val / max) * HT);
      towerAt(g, cx - TW / 2, ground, TW, h, c, { lit, sd: i });
      const n = textEl(fmt(val), 24, 0, i ? CREAM : acc);
      place(n, { cx, bottom: ground - h - 10 });
      n.real(g);
      place(textEl(WD_SHORT[day], 12, 0, i ? MUTED : acc), { cx, top: ground + 10 }).real(g);
    });
    foot(g, acc);
  },
};

const address: Card = {
  id: "address",
  get name() { return tr("Address", "Endereço"); },
  draw(g, { v, acc, map }) {
    const S = PX.S;
    if (!map || !v.lot) return;
    const where = placeName(map, v.lot);
    const t = C(where, Math.min(24, fitTo(where, W - 2 * MARGIN, 24)), acc, SAFE_T + 6);
    t.real(g);
    const t2 = C(tr("is where my building stands", "é onde fica meu prédio"), 12, MUTED, t.bottom + 12);
    t2.real(g);
    const MW = 300, my = t2.bottom + 24;
    const [px, py] = drawBayMap(g, map, acc, (W - MW) / 2, my, MW, v.lot);
    g.fillStyle = mix(BG, acc, 0.35);
    g.fillRect((px - 9) * S, (py - 9) * S, 18 * S, 18 * S);
    g.fillStyle = acc;
    g.fillRect((px - 4) * S, (py - 4) * S, 8 * S, 8 * S);
    const tag = textEl("@" + v.login, 12, 0, CREAM);
    const tw = wpx(tag);
    // The handle sits right of the pin, or left of it when it would leave the map.
    const right = px + 16 + tw <= W - MARGIN;
    place(tag, { left: right ? px + 16 : Math.max(MARGIN, px - 16 - tw), cy: py });
    g.fillStyle = BG;
    const lx = right ? px + 12 : Math.max(MARGIN, px - 16 - tw) - 4;
    g.fillRect(lx * S, (py - 10) * S, (tw + 8) * S, 20 * S);
    tag.real(g);
    C("© OpenStreetMap contributors", 12, "#4a4a52", my + MW + 8).real(g);
    foot(g, acc);
  },
};

/** The cards this dev can share, in the approved order. */
export function cardsFor(v: View, mapReady: boolean): Card[] {
  const list: Card[] = [tiles, summary, receipt, calendar];
  if (v.resident) list.push(resident);
  if (v.duel && v.total > 0) list.push(duel);
  if (v.lot && mapReady) list.push(address);
  return list;
}

/** Draws one card in a format onto a fresh canvas at `scale` device pixels per unit. */
export function renderCard(card: Card, ctx: CardCtx, format: FormatId, scale: number): HTMLCanvasElement {
  const F = FORMATS.find((f) => f.id === format)!;
  const prev = PX.S;
  PX.S = scale;
  try {
    const c = document.createElement("canvas");
    c.width = Math.round(F.w * scale);
    c.height = Math.round(F.h * scale);
    const g = c.getContext("2d")!;
    g.fillStyle = card.bg ? card.bg(ctx.acc) : BG;
    g.fillRect(0, 0, c.width, c.height);
    g.translate(F.dx * scale, F.dy * scale);
    card.draw(g, ctx);
    return c;
  } finally {
    PX.S = prev;
  }
}
