import { CREAM, MUTED, TEXT_EDGE, cutTo, mix, tr } from "../core";
import { foot, type Card } from "../cards";
import type { View } from "../view";
import { MAXW, RIGHT, cardLabel, fitIn, pctSign, rect, text } from "./card-kit";
import { fontOf } from "./language-card";

// #14 Top language's share cards. Why people post it: it's tribe, "I'm a TypeScript dev". The data
// is the share of the dev's commits by the languages of the repos they went to, so every line says
// "commits". Heroes are drawn from that split: the number, a hundred squares, GitHub's bar.

const INK = "#0d0d0f";
const OTHER = "#2a2a30";
const top3 = (v: View) => v.langs.slice(0, 3).filter((l) => l.pct > 0);
const tiersOf = (acc: string) => [acc, mix(acc, INK, 0.55), mix(acc, INK, 0.75)];
const nameFont = (name: string): "pixel" | "hero" => (fontOf(name) === "pixel" ? "pixel" : "hero");

/** Rule 5: the fact, then a verdict from the dev's world, tiered so it's true for any split. */
const verdict = (pct: number) =>
  pct >= 80 ? tr("Zero context switching.", "Zero troca de contexto.") : pct >= 50 ? tr("Main stack, side quests.", "Stack principal e side quests.") : tr("Full polyglot.", "Poliglota de carteirinha.");

// ─── 1. Reveal: the share huge, the language under it, what it counts ────────────────

const revealCard: Card = {
  id: "language-reveal",
  get name() {
    return tr("Reveal", "Revelação");
  },
  draw(g, { v, acc }) {
    const l = v.langs[0];
    const L = cardLabel(tr(`My language of ${v.year}`, `Minha linguagem de ${v.year}`), acc);
    L.draw(g);
    const F = nameFont(l.name);
    const ns = fitIn(l.name, MAXW, [32, 24, 16], F);
    // Measure the real pixels first, so the block centres on what shows.
    const pv = String(l.pct);
    const m = text(pv, 128, CREAM, { top: 0, left: 0 }, "hero");
    const ph = m.bottom - m.top, nh = text(l.name.toUpperCase(), ns, acc, { top: 0 }, F).bottom;
    const blockH = ph + 18 + nh + 18 + 12;
    const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
    const W0 = m.right - m.left + 12 + 16 * 5;
    const p = text(pv, 128, CREAM, { top: y0 - m.top, left: Math.round(180 - W0 / 2) }, "hero");
    p.draw(g);
    pctSign(g, p.right + 12, p.bottom, 16, CREAM);
    const n = text(cutTo(l.name.toUpperCase(), ns, MAXW, F), ns, acc, { top: p.bottom + 18 }, F);
    n.draw(g);
    text(tr(`of my commits in ${v.year}`, `dos meus commits em ${v.year}`), 12, CREAM, { top: n.bottom + 18 }).draw(g);
    foot(g, acc);
  },
};

// ─── 2. Hundred: 100 squares, one per percent of the year's commits ──────────────────

const hundredCard: Card = {
  id: "language-hundred",
  get name() {
    return tr("Hundred", "Cem");
  },
  draw(g, { v, acc }) {
    const ls = top3(v);
    const L = cardLabel(tr(`My commits in ${v.year}`, `Meus commits de ${v.year}`), acc, { left: TEXT_EDGE });
    L.draw(g);
    // 10 x 10, filled row by row: the top language in the accent, the next two dimmer, the rest empty.
    const C = 24, GAP = 4, GH = 10 * (C + GAP) - GAP;
    const blockH = GH + 24 + 12 + 12 + 12;
    const GY = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
    const tiers = tiersOf(acc);
    const owner: number[] = [];
    ls.forEach((x, i) => {
      for (let j = 0; j < x.pct && owner.length < 100; j++) owner.push(i);
    });
    for (let i = 0; i < 100; i++) rect(g, TEXT_EDGE + (i % 10) * (C + GAP), GY + Math.floor(i / 10) * (C + GAP), C, C, i < owner.length ? tiers[owner[i]] : OTHER);
    const top = ls[0];
    const k = text(tr(`${top.pct} of them are ${top.name}.`, `${top.pct} são ${top.name}.`), 12, CREAM, { top: GY + GH + 24, left: TEXT_EDGE });
    k.draw(g);
    text(tr("Each square is 1%.", "Cada quadrado é 1%."), 12, MUTED, { top: k.bottom + 12, left: TEXT_EDGE }).draw(g);
    foot(g, acc);
  },
};

// ─── 3. Bar: GitHub's language bar, thick, with its legend and the verdict ───────────

const barCard: Card = {
  id: "language-bar",
  get name() {
    return tr("Languages", "Linguagens");
  },
  draw(g, { v, acc }) {
    const L = cardLabel(tr(`Languages · ${v.year}`, `Linguagens · ${v.year}`), acc, { left: TEXT_EDGE });
    L.draw(g);
    const ls = top3(v);
    const rest = Math.max(0, 100 - ls.reduce((s, l) => s + l.pct, 0));
    const tiers = tiersOf(acc);
    const rows = [...ls.map((l, i) => ({ name: l.name, pct: l.pct, c: tiers[i] })), ...(rest > 0 ? [{ name: tr("Other", "Outras"), pct: rest, c: OTHER }] : [])];
    const BH = 96, RH = 40;
    const blockH = BH + 40 + rows.length * RH - 24 + 32 + 12;
    const by = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
    // Segments in proportion, 4 apart, the widest first.
    const gaps = (rows.length - 1) * 4;
    let x = TEXT_EDGE;
    rows.forEach((r, i) => {
      const w = i === rows.length - 1 ? RIGHT - x : Math.max(4, Math.round(((MAXW - gaps) * r.pct) / 100));
      rect(g, x, by, w, BH, r.c);
      x += w + 4;
    });
    let y = by + BH + 40;
    rows.forEach((r, i) => {
      rect(g, TEXT_EDGE, y + 2, 12, 12, r.c);
      text(cutTo(r.name, 16, MAXW - 120, fontOf(r.name)), 16, i === 0 ? CREAM : mix(CREAM, INK, 0.25), { top: y, left: TEXT_EDGE + 24 }, fontOf(r.name)).draw(g);
      text(`${r.pct}%`, 16, i === 0 ? acc : MUTED, { top: y, right: RIGHT }).draw(g);
      y += RH;
    });
    text(verdict(ls[0].pct), 12, MUTED, { top: y + 8, left: TEXT_EDGE }).draw(g);
    foot(g, acc);
  },
};

// ─── 4. Stack: each language's name sized by its share, biggest on top ───────────────

const stackCard: Card = {
  id: "language-stack",
  get name() {
    return tr("Stack", "Stack");
  },
  draw(g, { v, acc }) {
    const ls = top3(v);
    const L = cardLabel(tr(`My stack in ${v.year}`, `Minha stack em ${v.year}`), acc, { left: TEXT_EDGE });
    L.draw(g);
    // Size steps down by rank (sorted by share): each name strictly smaller than the one above.
    const SIZES = [56, 48, 40, 32, 24, 20, 16, 12];
    let cap = 57;
    const items = ls.map((l, i) => {
      const F = nameFont(l.name);
      const z = fitIn(l.name, MAXW, SIZES.filter((q) => q < cap && q <= [56, 32, 20][i]), F);
      cap = z;
      return { l, F, z, c: i === 0 ? CREAM : MUTED };
    });
    const GAP = 32, PG = 12;
    const ms = items.map((it) => text(it.l.name, it.z, it.c, { top: 0, left: 0 }, it.F));
    const blockH = ms.reduce((a, m) => a + (m.bottom - m.top) + PG + 12, 0) + GAP * (items.length - 1) + 40 + 12;
    let y = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
    items.forEach((it, i) => {
      const t = text(cutTo(it.l.name, it.z, MAXW, it.F), it.z, it.c, { top: y - ms[i].top, left: TEXT_EDGE }, it.F);
      t.draw(g);
      const p = text(`${it.l.pct}%`, 12, i === 0 ? acc : MUTED, { top: t.bottom + PG, left: TEXT_EDGE });
      p.draw(g);
      y = p.bottom + GAP;
    });
    text(tr("Bigger name, more commits.", "Quanto maior o nome, mais commits."), 12, MUTED, { top: y - GAP + 40, left: TEXT_EDGE }).draw(g);
    foot(g, acc);
  },
};

export const languageCards = (v: View): Card[] => (v.langs[0] ? [revealCard, hundredCard, barCard, stackCard] : []);
