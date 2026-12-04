import { CREAM, MUTED, TEXT_EDGE, fmt, mix, tr } from "../core";
import { foot, type Card } from "../cards";
import type { View } from "../view";
import { MAXW, RIGHT, cardLabel, fitIn, pctSign, rect, statRow, text } from "./card-kit";
import { hidOf } from "./hidden";

// #18 Hidden's share cards. Why people post it: their public graph looks quiet, but they shipped a lot
// in private repos. The data is GitHub's private contribution count against the year's total, so every
// line says "contributions". Heroes are that split: the share, a hundred squares, one bar, the count.

const INK = "#0d0d0f";
const OTHER = "#2a2a30";
const pub = (v: View) => Math.max(0, v.total - hidOf(v).n);

/** Rule 5: a verdict that is true for any share the story shows (20% and up). */
const verdict = (pct: number) =>
  pct >= 50 ? tr("Most of my year is off my public graph.", "Quase tudo fora do meu perfil público.") : pct >= 35 ? tr("Almost half, off my public graph.", "Quase metade fora do perfil público.") : tr(`1 in ${Math.round(100 / pct)} off my public graph.`, `1 em cada ${Math.round(100 / pct)} fora do perfil público.`);

// ─── 1. Reveal: the private share huge, what it counts under it ──────────────────────

const revealCard: Card = {
  id: "hidden-reveal",
  get name() {
    return tr("Reveal", "Revelação");
  },
  draw(g, { v, acc }) {
    const H = hidOf(v), pct = Math.round(H.share * 100);
    const L = cardLabel(tr(`My ${v.year} in private`, `Meu ${v.year} no privado`), acc);
    L.draw(g);
    const pv = String(pct);
    const m = text(pv, 128, CREAM, { top: 0, left: 0 }, "hero");
    const word = tr("PRIVATE", "PRIVADAS");
    const blockH = m.bottom - m.top + 18 + 24 + 18 + 12;
    const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
    const W0 = m.right - m.left + 12 + 16 * 5;
    const p = text(pv, 128, CREAM, { top: y0 - m.top, left: Math.round(180 - W0 / 2) }, "hero");
    p.draw(g);
    pctSign(g, p.right + 12, p.bottom, 16, CREAM);
    const n = text(word, 24, acc, { top: p.bottom + 18 }, "bold");
    n.draw(g);
    text(tr(`of my contributions in ${v.year}`, `das minhas contribuições em ${v.year}`), 12, CREAM, { top: n.bottom + 18 }).draw(g);
    foot(g, acc);
  },
};

// ─── 2. Hundred: 100 squares, the private ones in the accent ─────────────────────────

const hundredCard: Card = {
  id: "hidden-hundred",
  get name() {
    return tr("Hundred", "Cem");
  },
  draw(g, { v, acc }) {
    const pct = Math.round(hidOf(v).share * 100);
    const L = cardLabel(tr(`My contributions in ${v.year}`, `Minhas contribuições de ${v.year}`), acc, { left: TEXT_EDGE });
    L.draw(g);
    const C = 24, GAP = 4, GH = 10 * (C + GAP) - GAP;
    const blockH = GH + 24 + 12 + 12 + 12;
    const GY = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
    for (let i = 0; i < 100; i++) rect(g, TEXT_EDGE + (i % 10) * (C + GAP), GY + Math.floor(i / 10) * (C + GAP), C, C, i < pct ? acc : OTHER);
    const k = text(tr(`${pct} of them are private.`, `${pct} são privadas.`), 12, CREAM, { top: GY + GH + 24, left: TEXT_EDGE });
    k.draw(g);
    text(tr("Each square is 1%.", "Cada quadrado é 1%."), 12, MUTED, { top: k.bottom + 12, left: TEXT_EDGE }).draw(g);
    foot(g, acc);
  },
};

// ─── 3. Bar: private and public as one bar, the counts, the verdict ──────────────────

const barCard: Card = {
  id: "hidden-bar",
  get name() {
    return tr("Split", "Divisão");
  },
  draw(g, { v, acc }) {
    const H = hidOf(v), pct = Math.round(H.share * 100);
    const L = cardLabel(tr(`Private vs public · ${v.year}`, `Privado vs público · ${v.year}`), acc, { left: TEXT_EDGE });
    L.draw(g);
    const rows = [
      { name: tr("Private", "Privadas"), n: H.n, pct, c: acc },
      { name: tr("Public", "Públicas"), n: pub(v), pct: 100 - pct, c: mix(acc, INK, 0.75) },
    ];
    const BH = 96, RH = 40;
    const blockH = BH + 40 + rows.length * RH - 24 + 32 + 12;
    const by = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
    const w0 = Math.max(4, Math.round(((MAXW - 4) * pct) / 100));
    rect(g, TEXT_EDGE, by, w0, BH, rows[0].c);
    rect(g, TEXT_EDGE + w0 + 4, by, RIGHT - TEXT_EDGE - w0 - 4, BH, rows[1].c);
    let y = by + BH + 40;
    rows.forEach((r, i) => {
      rect(g, TEXT_EDGE, y + 2, 12, 12, r.c);
      text(r.name, 16, i === 0 ? CREAM : mix(CREAM, INK, 0.25), { top: y, left: TEXT_EDGE + 24 }, "bold").draw(g);
      text(fmt(r.n), 16, i === 0 ? acc : MUTED, { top: y, right: RIGHT }, "bold").draw(g);
      y += RH;
    });
    text(verdict(pct), 12, MUTED, { top: y + 8, left: TEXT_EDGE }).draw(g);
    foot(g, acc);
  },
};

// ─── 4. Count: the private contributions as a number, public and total under it ──────

const countCard: Card = {
  id: "hidden-count",
  get name() {
    return tr("Count", "Contagem");
  },
  draw(g, { v, acc }) {
    const H = hidOf(v);
    const L = cardLabel(tr(`My ${v.year} in private`, `Meu ${v.year} no privado`), acc, { left: TEXT_EDGE });
    L.draw(g);
    const num = fmt(H.n);
    const ns = fitIn(num, MAXW, [96, 72, 64, 56], "hero");
    const m = text(num, ns, CREAM, { top: 0, left: 0 }, "hero");
    const blockH = m.bottom - m.top + 16 + 24 + 16 + 12 + 48 + 1 + 24 + 32;
    const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
    const t = text(num, ns, CREAM, { top: y0 - m.top, left: TEXT_EDGE }, "hero");
    t.draw(g);
    const w = text(H.n === 1 ? tr("PRIVATE", "PRIVADA") : tr("PRIVATE", "PRIVADAS"), 24, acc, { top: t.bottom + 16, left: TEXT_EDGE }, "bold");
    w.draw(g);
    const c = text(H.n === 1 ? tr("contribution in private repos", "contribuição em repos privados") : tr("contributions in private repos", "contribuições em repos privados"), 12, CREAM, { top: w.bottom + 16, left: TEXT_EDGE });
    c.draw(g);
    rect(g, TEXT_EDGE, c.bottom + 48, MAXW, 1, OTHER);
    statRow(g, c.bottom + 48 + 24, [
      [tr("PUBLIC", "PÚBLICAS"), fmt(pub(v))],
      [tr("TOTAL", "TOTAL"), fmt(v.total)],
    ], CREAM);
    foot(g, acc);
  },
};

export const hiddenCards = (v: View): Card[] => (v.x && v.x.priv >= 50 && v.x.priv / Math.max(1, v.total) >= 0.2 ? [revealCard, hundredCard, barCard, countCard] : []);
