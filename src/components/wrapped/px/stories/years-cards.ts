import { BORDER, CREAM, MUTED, TEXT_EDGE, fmt, mix, tr } from "../core";
import { foot, type Card } from "../cards";
import { drawTower, makeTower } from "../scene";
import { MAXW, RIGHT, cardLabel, fitIn, rect, statRow, text } from "./card-kit";
import type { Yr } from "./years";

// #31 Years' share cards (after the time machine). Why people post it: seniority. "I've been on
// GitHub since 2015" is a flex every dev reads at a glance, and the first year next to this one is the
// "how it started / how it's going" joke everybody already knows.

const INK = "#0d0d0f";
const contribWord = (n: number) => (n === 1 ? tr("contribution", "contribuição") : tr("contributions", "contribuições"));

// ─── 1. First: the first year on GitHub huge, the years and the all-time count ──────

function firstCard(ys: Yr[]): Card {
  return {
    id: "years-first",
    get name() {
      return tr("Since", "Desde");
    },
    draw(g, { acc }) {
      const L = cardLabel(tr("My GitHub", "Meu GitHub"), acc);
      L.draw(g);
      const first = String(ys[0].year);
      const m = text(first, 128, CREAM, { top: 0 }, "hero");
      const word = tr("MY FIRST YEAR", "MEU PRIMEIRO ANO");
      const blockH = m.bottom - m.top + 18 + 24 + 48 + 1 + 24 + 32;
      const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
      const p = text(first, fitIn(first, MAXW, [128, 96], "hero"), CREAM, { top: y0 - m.top }, "hero");
      p.draw(g);
      const w = text(word, 24, acc, { top: p.bottom + 18 }, "bold");
      w.draw(g);
      const n = ys.filter((y) => y.total > 0).length;
      const all = ys.reduce((s2, y) => s2 + y.total, 0);
      rect(g, TEXT_EDGE, w.bottom + 48, MAXW, 1, BORDER);
      statRow(g, w.bottom + 48 + 24, [
        [tr("YEARS WITH CONTRIBUTIONS", "ANOS COM CONTRIBUIÇÕES"), fmt(n)],
        [tr("IN ALL", "NO TOTAL"), fmt(all)],
      ], CREAM);
      foot(g, acc);
    },
  };
}

// ─── 2. Bars: one bar per year, the busiest in the accent ────────────────────────────

function barsCard(ys: Yr[]): Card {
  return {
    id: "years-bars",
    get name() {
      return tr("Every year", "Cada ano");
    },
    draw(g, { acc }) {
      const L = cardLabel(tr("My contributions, year by year", "Minhas contribuições, ano a ano"), acc, { left: TEXT_EDGE });
      L.draw(g);
      const peak = ys.reduce((a, y) => (y.total > a.total ? y : a), ys[0]);
      const name = String(peak.year);
      const m = text(name, 56, CREAM, { top: 0, left: 0 }, "hero");
      const CH = 176, blockH = m.bottom - m.top + 16 + 12 + 40 + CH + 12 + 8;
      const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
      const n = text(name, 56, CREAM, { top: y0 - m.top, left: TEXT_EDGE }, "hero");
      n.draw(g);
      const c = text(tr(`my busiest year, ${fmt(peak.total)} contributions`, `meu ano mais cheio, ${fmt(peak.total)} contribuições`), 12, acc, { top: n.bottom + 16, left: TEXT_EDGE });
      c.draw(g);
      const top = c.bottom + 40, base = top + CH, max = peak.total || 1;
      const k = ys.length, G2 = k > 14 ? 2 : 4;
      const step = (MAXW + G2) / k, bw = Math.max(2, Math.round(step) - G2);
      ys.forEach((y, i) => {
        const bh = y.total ? Math.max(4, Math.round((CH * y.total) / max)) : 2;
        const bx = Math.round(TEXT_EDGE + i * step);
        rect(g, bx, base - bh, bw, bh, y === peak ? acc : mix(acc, INK, 0.7));
      });
      text(String(ys[0].year), 8, MUTED, { top: base + 12, left: TEXT_EDGE }, "bold").draw(g);
      text(String(ys[k - 1].year), 8, MUTED, { top: base + 12, right: RIGHT }, "bold").draw(g);
      foot(g, acc);
    },
  };
}

// ─── 3. How it started, how it's going: the first year's panel over this year's ──────

function startedCard(ys: Yr[]): Card {
  return {
    id: "years-started",
    get name() {
      return tr("How it started", "Como começou");
    },
    draw(g, { acc }) {
      const L = cardLabel(tr("My GitHub", "Meu GitHub"), acc);
      L.draw(g);
      const a = ys[0], b = ys[ys.length - 1];
      const max = Math.max(1, a.total, b.total);
      const panels: [Yr, string, number, boolean][] = [
        [a, tr("HOW IT STARTED", "COMO COMEÇOU"), 144, false],
        [b, tr("HOW IT'S GOING", "COMO ESTÁ INDO"), 192, true],
      ];
      let y = L.bottom + 32;
      panels.forEach(([yr, cap, ph, now], i) => {
        rect(g, TEXT_EDGE, y, MAXW, ph, "#141418");
        rect(g, TEXT_EDGE, y + ph - 2, MAXW, 2, BORDER);
        const IN = TEXT_EDGE + 16;
        const c = text(cap, 8, now ? acc : MUTED, { top: y + 16, left: IN }, "bold");
        c.draw(g);
        const year = text(String(yr.year), now ? 32 : 24, CREAM, { top: c.bottom + 16, left: IN }, "hero");
        year.draw(g);
        const ns = now ? fitIn(fmt(yr.total), 168, [48, 40, 32], "hero") : 24;
        // The count sits on the panel's floor: its word 24 above the floor, the number 12 over the word.
        const wTop = y + ph - 24 - 6;
        const capH = text(fmt(yr.total), ns, CREAM, { top: 0 }, "hero").bottom;
        text(fmt(yr.total), ns, now ? acc : CREAM, { top: wTop - 12 - capH, left: IN }, "hero").draw(g);
        text(contribWord(yr.total), 8, MUTED, { top: wTop, left: IN }, "bold").draw(g);
        // The dev's tower for that year, standing on the panel's floor.
        const room = ph - 32;
        const th = Math.max(8, Math.round(room * Math.sqrt(yr.total / max)));
        const tw = makeTower(RIGHT - 16 - 56, 56, th, 40 + i);
        drawTower(g, tw, y + ph - 2, 0, { lit: now ? 1 : 0.5, blink: false, on: acc });
        y += ph + 16;
      });
      foot(g, acc);
    },
  };
}

export const yearsCards = (ys: Yr[]): Card[] => [firstCard(ys), barsCard(ys), startedCard(ys)];
