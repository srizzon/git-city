import { CREAM, MUTED, TEXT_EDGE, W, cutTo, fmt, mix, tr } from "../core";
import { foot, type Card } from "../cards";
import type { View } from "../view";
import { MAXW, RIGHT, cardLabel, face, fitIn, framedFace, rect, text } from "./card-kit";

// #29 Crew's share cards. Why people post it: to thank and tag the devs who reviewed or merged their
// PRs. The data counts PRs per person, so every line says "reviewed or merged my PRs".

type Crew = NonNullable<NonNullable<View["x"]>["crew"]>;
type Person = Crew["people"][number];
const INK = "#0d0d0f";
const devs = (n: number) => (n === 1 ? "DEV" : "DEVS");
const prs = (n: number) => (n === 1 ? "PR" : "PRs");

// ─── 1. Crew: how many devs, then their faces and handles ────────────────────────────

function crewCard(c: Crew): Card {
  const shown = c.people.slice(0, 6);
  const fs = shown.map((p) => face(p.avatarUrl));
  return {
    id: "crew-faces",
    get name() {
      return tr("Crew", "Turma");
    },
    ready: Promise.all(fs.map((f) => f.ready)),
    draw(g, { v, acc }) {
      const L = cardLabel(tr(`My code review in ${v.year}`, `Meu code review em ${v.year}`), acc, { left: TEXT_EDGE });
      L.draw(g);
      // Faces: one big when alone, then 2, 3 or 4 a row as the crew grows.
      const cols = shown.length <= 4 ? 2 : 3;
      const more = c.n - shown.length;
      const FS = cols === 2 ? 88 : 64, CW = MAXW / cols, RH = FS + 28;
      const rows = Math.ceil(shown.length / cols);
      const num = fmt(c.n);
      const m = text(num, 96, CREAM, { top: 0, left: 0 }, "hero");
      const blockH = m.bottom - m.top + 16 + 12 + 32 + rows * RH - 8 + (more > 0 ? 20 : 0);
      const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
      const n = text(num, 96, CREAM, { top: y0 - m.top, left: TEXT_EDGE }, "hero");
      n.draw(g);
      text(devs(c.n), 24, acc, { top: n.bottom - 19, left: n.right + 12 }, "bold").draw(g);
      const line = text(tr(`reviewed or merged my PRs`, `revisaram ou mergearam meus PRs`), 12, CREAM, { top: n.bottom + 16, left: TEXT_EDGE });
      line.draw(g);
      const gy = line.bottom + 32;
      shown.forEach((p, i) => {
        const r = Math.floor(i / cols), k = i % cols;
        const x = TEXT_EDGE + k * CW;
        const y = gy + r * RH;
        framedFace(g, fs[i].img, x, y, FS, i === 0 ? acc : "#2a2a30", 2, 16);
        text(cutTo(`@${p.login}`, 8, CW - 16, "bold"), 8, i === 0 ? acc : CREAM, { top: y + FS + 10, left: x }, "bold").draw(g);
      });
      if (more > 0) text(tr(`and ${fmt(more)} more`, `e mais ${fmt(more)}`), 8, MUTED, { top: gy + rows * RH + 4, left: TEXT_EDGE }).draw(g);
      foot(g, acc);
    },
  };
}

// ─── 2. Top: the dev who reviewed or merged the most, face big ───────────────────────

function topCard(p: Person, alone: boolean): Card {
  const f = face(p.avatarUrl);
  return {
    id: "crew-top",
    get name() {
      return tr("Top reviewer", "Quem mais revisou");
    },
    ready: f.ready,
    draw(g, { v, acc }) {
      const L = cardLabel(alone ? tr(`My code review in ${v.year}`, `Meu code review em ${v.year}`) : tr(`My top reviewer of ${v.year}`, `Quem mais revisou meus PRs em ${v.year}`), acc);
      L.draw(g);
      const FS = 176, h = `@${p.login}`;
      const hs = fitIn(h, MAXW, [32, 24, 16], "hero");
      const blockH = FS + 32 + hs + 18 + 12;
      const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
      framedFace(g, f.img, W / 2 - FS / 2, y0, FS, acc, 4, 32);
      const t = text(cutTo(h, hs, MAXW, "hero"), hs, CREAM, { top: y0 + FS + 32 }, "hero");
      t.draw(g);
      text(tr(`reviewed or merged ${fmt(p.n)} ${prs(p.n)} of mine`, `revisou ou mergeou ${fmt(p.n)} ${prs(p.n)} meus`), 12, acc, { top: t.bottom + 18 }).draw(g);
      foot(g, acc);
    },
  };
}

// ─── 3. Board: the reviewers ranked, a bar each as long as their PRs ─────────────────

function boardCard(c: Crew): Card {
  const rows = c.people.slice(0, 5);
  const fs = rows.map((p) => face(p.avatarUrl));
  return {
    id: "crew-board",
    get name() {
      return tr("Ranking", "Ranking");
    },
    ready: Promise.all(fs.map((f) => f.ready)),
    draw(g, { v, acc }) {
      const L = cardLabel(tr(`Who reviewed my PRs most, ${v.year}`, `Quem mais revisou meus PRs, ${v.year}`), acc, { left: TEXT_EDGE });
      L.draw(g);
      const RH = 64, blockH = 12 + 20 + rows.length * RH - 16;
      let y = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
      text(tr("REVIEWER", "QUEM"), 8, MUTED, { top: y, left: TEXT_EDGE + 40 }, "bold").draw(g);
      text("PRs", 8, MUTED, { top: y, right: RIGHT }, "bold").draw(g);
      y += 20;
      const max = rows[0].n || 1;
      rows.forEach((p, i) => {
        const on = i === 0;
        text(String(i + 1), 24, on ? acc : MUTED, { top: y + 6, left: TEXT_EDGE }, "hero").draw(g);
        framedFace(g, fs[i].img, TEXT_EDGE + 40, y, 36, on ? acc : "#2a2a30", 1, 12);
        const nv = text(fmt(p.n), 16, on ? acc : CREAM, { top: y + 2, right: RIGHT }, "bold");
        nv.draw(g);
        const X = TEXT_EDGE + 88, room = nv.left - X - 12;
        text(cutTo(`@${p.login}`, 12, room, "bold"), 12, on ? CREAM : MUTED, { top: y + 2, left: X }, "bold").draw(g);
        rect(g, X, y + 30, RIGHT - X, 4, "#2a2a30");
        rect(g, X, y + 30, Math.max(4, Math.round(((RIGHT - X) * p.n) / max)), 4, on ? acc : mix(acc, INK, 0.6));
        y += RH;
      });
      foot(g, acc);
    },
  };
}

// ─── 4. Reviews: the year's review and merge count on my PRs ─────────────────────────

function reviewsCard(c: Crew): Card {
  const shown = c.people.slice(0, 8);
  const fs = shown.map((p) => face(p.avatarUrl));
  return {
    id: "crew-reviews",
    get name() {
      return tr("Reviews", "Revisões");
    },
    ready: Promise.all(fs.map((f) => f.ready)),
    draw(g, { v, acc }) {
      const total = c.people.reduce((a, p) => a + p.n, 0);
      const L = cardLabel(tr(`My PRs in ${v.year}`, `Meus PRs em ${v.year}`), acc, { left: TEXT_EDGE });
      L.draw(g);
      const num = `${fmt(total)}${c.n > c.people.length ? "+" : ""}`;
      const noun = total === 1 ? tr("REVIEW", "REVISÃO") : tr("REVIEWS", "REVISÕES");
      const m = text(num, 128, CREAM, { top: 0, left: 0 }, "hero");
      const FS = shown.length <= 3 ? 64 : 32, blockH = m.bottom - m.top + 18 + 24 + 16 + 12 + 40 + FS;
      const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
      const t = text(num, fitIn(num, MAXW, [128, 96, 72], "hero"), CREAM, { top: y0 - m.top, left: TEXT_EDGE }, "hero");
      t.draw(g);
      const nn = text(noun, 24, acc, { top: t.bottom + 18, left: TEXT_EDGE }, "bold");
      nn.draw(g);
      const by = c.n === 1 ? tr("or merges, by 1 dev", "ou merges, de 1 dev") : tr(`or merges, by ${fmt(c.n)} devs`, `ou merges, de ${fmt(c.n)} devs`);
      const l = text(by, 12, CREAM, { top: nn.bottom + 16, left: TEXT_EDGE });
      l.draw(g);
      // Their faces in one row, overlapping nothing, 8 at most.
      shown.forEach((_, i) => framedFace(g, fs[i].img, TEXT_EDGE + i * (FS + 8), l.bottom + 40, FS, i === 0 ? acc : "#2a2a30", FS > 32 ? 2 : 1, FS > 32 ? 16 : 12));
      foot(g, acc);
    },
  };
}

// ─── Alone: the pair (me and the one reviewer) and one square per PR ─────────────────

function pairCard(p: Person): Card {
  const f = face(p.avatarUrl);
  return {
    id: "crew-pair",
    get name() {
      return tr("Pair", "Dupla");
    },
    ready: f.ready,
    draw(g, { v, img, acc }) {
      const L = cardLabel(tr(`My PRs in ${v.year}`, `Meus PRs em ${v.year}`), acc, { left: TEXT_EDGE });
      L.draw(g);
      // Me on the left (I opened), them on the right (they reviewed or merged), the count under.
      const FS = 120, X2 = RIGHT - FS;
      const m = text(fmt(p.n), 96, CREAM, { top: 0, left: 0 }, "hero");
      const blockH = FS + 12 + 8 + 40 + (m.bottom - m.top) + 16 + 12 + 10 + 12;
      const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
      framedFace(g, img, TEXT_EDGE, y0, FS, "#2a2a30", 2, 24);
      framedFace(g, f.img, X2, y0, FS, acc, 2, 24);
      text(cutTo(`@${v.login}`, 8, FS, "bold"), 8, CREAM, { top: y0 + FS + 12, left: TEXT_EDGE }, "bold").draw(g);
      text(cutTo(`@${p.login}`, 8, FS, "bold"), 8, acc, { top: y0 + FS + 12, left: X2 }, "bold").draw(g);
      const t = text(fmt(p.n), 96, CREAM, { top: y0 + FS + 60 - m.top, left: TEXT_EDGE }, "hero");
      t.draw(g);
      text(prs(p.n), 24, acc, { top: t.bottom - 19, left: t.right + 12 }, "bold").draw(g);
      const l1 = text(tr("I opened,", "eu abri,"), 12, CREAM, { top: t.bottom + 16, left: TEXT_EDGE });
      l1.draw(g);
      const s2 = tr(`@${p.login} reviewed or merged`, `@${p.login} revisou ou mergeou`);
      text(cutTo(s2, 12, MAXW), 12, CREAM, { top: l1.bottom + 10, left: TEXT_EDGE }).draw(g);
      foot(g, acc);
    },
  };
}

function squaresCard(p: Person): Card {
  return {
    id: "crew-squares",
    get name() {
      return tr("Squares", "Quadrados");
    },
    draw(g, { v, acc }) {
      const L = cardLabel(tr(`My PRs in ${v.year}`, `Meus PRs em ${v.year}`), acc, { left: TEXT_EDGE });
      L.draw(g);
      const shown = Math.min(p.n, 50), C = 20, G = 8, rows = Math.ceil(shown / 10);
      const m = text(fmt(p.n), 96, CREAM, { top: 0, left: 0 }, "hero");
      const blockH = m.bottom - m.top + 16 + 12 + 10 + 12 + 40 + rows * (C + G) - G + 24 + 12;
      const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
      const t = text(fmt(p.n), 96, CREAM, { top: y0 - m.top, left: TEXT_EDGE }, "hero");
      t.draw(g);
      text(prs(p.n), 24, acc, { top: t.bottom - 19, left: t.right + 12 }, "bold").draw(g);
      const c1 = text(tr("of mine, reviewed or merged", "meus, revisados ou mergeados"), 12, CREAM, { top: t.bottom + 16, left: TEXT_EDGE });
      c1.draw(g);
      const c = text(cutTo(tr(`by @${p.login}`, `por @${p.login}`), 12, MAXW), 12, CREAM, { top: c1.bottom + 10, left: TEXT_EDGE });
      c.draw(g);
      for (let i = 0; i < shown; i++) rect(g, TEXT_EDGE + (i % 10) * (C + G), c.bottom + 40 + Math.floor(i / 10) * (C + G), C, C, acc);
      const end = c.bottom + 40 + rows * (C + G) - G + 24;
      text(p.n > shown ? tr(`One square per PR, first ${shown}.`, `Cada quadrado é 1 PR, os ${shown} primeiros.`) : tr("One square per PR.", "Cada quadrado é 1 PR."), 12, MUTED, { top: end, left: TEXT_EDGE }).draw(g);
      foot(g, acc);
    },
  };
}

export const crewCards = (v: View): Card[] => {
  const c = v.x?.crew;
  if (!c || c.n < 1) return [];
  const p0 = c.people[0];
  return c.n >= 2 ? [crewCard(c), topCard(p0, false), boardCard(c), reviewsCard(c)] : [topCard(p0, true), pairCard(p0), squaresCard(p0), reviewsCard(c)];
};
