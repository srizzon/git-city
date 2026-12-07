import { BORDER, BODY, CREAM, MONTH_SHORT, MUTED, RAISED, TEXT_EDGE, W, fmt, mix, rnd, setSeed, tr } from "../core";
import { foot, type Card } from "../cards";
import type { View } from "../view";
import { LABEL_Y, MAXW, RIGHT, cardLabel, fitIn, rect, rule, statRow, text } from "./card-kit";
import { tiers } from "./total-keyboard";

// #5 Total's share cards: four ways to post the year's contributions, each built on what the story
// shows (the ladder of titles, the keyboard) or on what the number is made of (the days, the months).

const INK = "#0d0d0f";
const TILE = "#1e1e24";
const noun = (n: number) => (n === 1 ? tr("contribution", "contribuição") : tr("contributions", "contribuições"));
const days = (n: number) => (n === 1 ? tr("day", "dia") : tr("days", "dias"));
/** Levels 0-4 as the accent's shades on a dark card. */
const shade = (acc: string, lv: number) => mix(TILE, acc, [0, 0.28, 0.5, 0.75, 1][Math.max(0, Math.min(4, lv))]);

// ─── 1. Title: the title is the hero; the ladder under it says what the title means ──

const titleCard: Card = {
  id: "total-title",
  get name() {
    return tr("Title", "Título");
  },
  draw(g, { v, acc }) {
    const L = cardLabel(tr(`My ${v.year} title`, `Meu título de ${v.year}`), acc);
    L.draw(g);
    const all = tiers();
    let at = 0;
    all.forEach((t, i) => v.total >= t.n && (at = i));
    // Five titles around the dev's own: two below, two above (shifted at the ends of the ladder).
    const from = Math.max(0, Math.min(at - 2, all.length - 5));
    const T = all.slice(from, from + 5);
    at -= from;
    const word = T[at].word;
    const hero = text(word, fitIn(word, MAXW, [48, 40, 32, 24], "bold"), CREAM, { top: L.bottom + 32 }, "bold");
    hero.draw(g);
    const sub = text(`${fmt(v.total)} ${noun(v.total)}`, 16, acc, { top: hero.bottom + 16 }, "bold");
    sub.draw(g);
    // The ladder, quiet: every title and where it starts, the dev's in the accent with a bar.
    // Ten titles: the rows shrink to fit between the count and the footer, at least 24 under the count.
    const HEAD = 24, BOTTOM = 496, GAP = 24;
    const ROW = Math.min(32, Math.floor((BOTTOM - sub.bottom - GAP - HEAD) / T.length));
    const blockH = HEAD + T.length * ROW;
    const y0 = Math.round(Math.max(sub.bottom + GAP, sub.bottom + (BOTTOM - sub.bottom - blockH) / 2));
    text(tr("TITLES BY CONTRIBUTIONS", "TÍTULOS POR CONTRIBUIÇÕES"), 8, MUTED, { top: y0, left: TEXT_EDGE }, "bold").draw(g);
    rule(g, y0 + 16);
    for (let i = T.length - 1; i >= 0; i--) {
      const t = T[i], y = y0 + HEAD + (T.length - 1 - i) * ROW;
      const mine = i === at;
      const c = mine ? acc : i < at ? MUTED : "#4a4a54";
      const ty = y + Math.round(ROW / 2) - 4; // the row's text, centred as it was at 32
      const bh = Math.min(20, ROW - 6);
      if (mine) rect(g, TEXT_EDGE, ty + 4 - bh / 2, 4, bh, acc); // centred on the 12px caps
      const r = text(`${fmt(t.n)}+`, 12, mine ? acc : i < at ? MUTED : "#4a4a54", { top: ty, right: RIGHT });
      r.draw(g);
      const x = TEXT_EDGE + (mine ? 16 : 0);
      text(t.word, fitIn(t.word, r.left - 16 - x, [12, 8], "bold"), c, { top: ty, left: x }, "bold").draw(g);
    }
    foot(g, acc);
  },
};

// ─── 2. Keyboard: the story's keyboard, its keys worn by the year ─────────────────────

const keysCard: Card = {
  id: "total-keys",
  get name() {
    return tr("Keyboard", "Teclado");
  },
  draw(g, { v, acc }) {
    const L = cardLabel(tr(`My ${v.year} at the keyboard`, `Meu ${v.year} no teclado`), acc);
    L.draw(g);
    const num = text(fmt(v.total), fitIn(fmt(v.total), MAXW, [72, 64, 56, 48], "hero"), CREAM, { top: L.bottom + 32 }, "hero");
    num.draw(g);
    const n = text(noun(v.total), 16, acc, { top: num.bottom + 16 }, "bold");
    n.draw(g);
    // 4 rows of keys (11, 10, 9, 9) offset like a real board, Enter on row 3, the space bar under.
    const STEP = (MAXW + 3) / 11, K = STEP - 3, KH = 5 * STEP - 3;
    const KY = Math.round(n.bottom + (430 - n.bottom - KH) / 2); // centred between the noun and the rule
    const keys: { x: number; y: number; w: number }[] = [];
    [11, 10, 9, 9].forEach((cnt, r) => {
      for (let i = 0; i < cnt; i++) keys.push({ x: TEXT_EDGE + r * STEP * 0.25 + i * STEP, y: KY + r * STEP, w: K });
    });
    // Each key is a stretch of the year in order (Jan top left, Dec bottom right), shaded by how busy it was.
    const yearDays = v.levels.length;
    keys.forEach((k, i) => {
      const a = Math.floor((i * yearDays) / keys.length), b = Math.max(a + 1, Math.floor(((i + 1) * yearDays) / keys.length));
      const lv = v.levels.slice(a, b);
      const avg = lv.reduce((s, x) => s + x, 0) / Math.max(1, lv.length);
      rect(g, k.x, k.y, k.w, K, avg > 0 ? mix(RAISED, acc, Math.min(1, 0.12 + avg / 4)) : RAISED);
      rect(g, k.x, k.y + K - 3, k.w, 3, avg > 0 ? mix(BORDER, acc, Math.min(1, avg / 5)) : BORDER);
    });
    // Enter: lit, the end of the year's last line.
    const ex = TEXT_EDGE + 2 * STEP * 0.25 + 9 * STEP, ey = KY + 2 * STEP;
    rect(g, ex, ey, RIGHT - ex, K, acc);
    text("↵", 12, INK, { top: ey + K / 2 - 4, cx: ex + (RIGHT - ex) / 2 }, "bold").draw(g);
    // Space bar, with the days the dev showed up.
    const sx = TEXT_EDGE + 2.5 * STEP, sy = KY + 4 * STEP;
    rect(g, sx, sy, RIGHT - 2.5 * STEP - sx, K, RAISED);
    rect(g, sx, sy + K - 3, RIGHT - 2.5 * STEP - sx, 3, BORDER);
    text(tr(`${fmt(v.activeDays)} active ${days(v.activeDays)}`, `${fmt(v.activeDays)} ${days(v.activeDays)} ativos`), 8, CREAM, { top: sy + K / 2 - 4 }, "bold").draw(g);
    rule(g, 430);
    statRow(
      g,
      446,
      [
        [tr("BEST MONTH", "MELHOR MÊS"), MONTH_SHORT[v.bestMonth]],
        [tr("LONGEST STREAK", "MAIOR STREAK"), v.streak ? `${fmt(v.streak.n)} ${days(v.streak.n)}` : "-"],
      ],
      CREAM,
    );
    foot(g, acc);
  },
};

// ─── 3. Day by day: the GitHub graph standing up, the number beside it ────────────────

const graphCard: Card = {
  id: "total-graph",
  get name() {
    return tr("Day by day", "Dia a dia");
  },
  draw(g, { v, acc }) {
    // The graph: weeks as rows (Jan on top), weekdays as columns, flush right on the grid.
    const STEP = 7.2, C = 6, weeks = Math.ceil((v.levels.length + v.jan1Mon) / 7);
    const GW = 7 * STEP - (STEP - C), GX = RIGHT - GW, GY = LABEL_Y, GH = weeks * STEP - (STEP - C);
    v.levels.forEach((lv, d) => {
      const k = d + v.jan1Mon;
      rect(g, GX + (k % 7) * STEP, GY + Math.floor(k / 7) * STEP, C, C, lv > 0 ? shade(acc, lv) : TILE);
    });
    // Month initials beside the week each month starts in.
    for (let m = 0; m < 12; m++) {
      const doy = Math.round((Date.UTC(v.year, m, 1) - Date.UTC(v.year, 0, 1)) / 864e5);
      const row = Math.floor((doy + v.jan1Mon) / 7);
      text(MONTH_SHORT[m].slice(0, 1), 8, m === v.bestMonth ? acc : MUTED, { top: GY + row * STEP, right: GX - 8 }, "bold").draw(g);
    }
    // The words, flush left in the column beside it.
    const COL = GX - 8 - 16 - TEXT_EDGE;
    const L = cardLabel(tr(`My ${v.year},`, `Meu ${v.year},`), acc, { left: TEXT_EDGE });
    L.draw(g);
    const L2 = text(tr("day by day", "dia a dia"), 12, acc, { top: L.bottom + 8, left: TEXT_EDGE }, "bold");
    L2.draw(g);
    // Three facts stacked, the last one ending on the graph's bottom line.
    const facts: [string, string][] = [
      [tr("ACTIVE DAYS", "DIAS ATIVOS"), fmt(v.activeDays)],
      [tr("BEST MONTH", "MELHOR MÊS"), MONTH_SHORT[v.bestMonth]],
      [tr("LONGEST STREAK", "MAIOR STREAK"), v.streak ? `${fmt(v.streak.n)} ${days(v.streak.n)}` : "-"],
    ];
    const bottom = GY + GH;
    const factsTop = bottom - facts.length * 44 + 16;
    // The number and its noun, centred in the room between the label and the facts.
    const NS = fitIn(fmt(v.total), COL, [64, 56, 48, 40], "hero"), US = fitIn(noun(v.total), COL, [16, 12], "bold");
    const probe = text(fmt(v.total), NS, CREAM, { top: 0, left: TEXT_EDGE }, "hero"), uProbe = text(noun(v.total), US, acc, { top: 0, left: TEXT_EDGE }, "bold");
    const blockH = probe.bottom + 16 + uProbe.bottom;
    const ntop = Math.round(L2.bottom + (factsTop - L2.bottom - blockH) / 2);
    const num = text(fmt(v.total), NS, CREAM, { top: ntop, left: TEXT_EDGE }, "hero");
    num.draw(g);
    text(noun(v.total), US, acc, { top: num.bottom + 16, left: TEXT_EDGE }, "bold").draw(g);
    facts.forEach(([l, val], i) => {
      const top = bottom - (facts.length - i) * 44 + 16;
      text(l, 8, MUTED, { top, left: TEXT_EDGE }, "bold").draw(g);
      text(val, 16, CREAM, { top: top + 16, left: TEXT_EDGE }, "bold").draw(g);
    });
    foot(g, acc);
  },
};

// ─── 4. Building: the year as a Git City tower, one floor per month ──────────────────

const buildingCard: Card = {
  id: "total-building",
  get name() {
    return tr("Building", "Prédio");
  },
  draw(g, { v, acc }) {
    const L = cardLabel(tr(`My ${v.year} building`, `Meu prédio de ${v.year}`), acc);
    L.draw(g);
    const num = text(fmt(v.total), fitIn(fmt(v.total), MAXW, [64, 56, 48], "hero"), CREAM, { top: L.bottom + 32 }, "hero");
    num.draw(g);
    const nn = text(noun(v.total), 16, acc, { top: num.bottom + 16 }, "bold");
    nn.draw(g);
    const GROUND = 472, FLOOR = 16, BW = 128, BX = W / 2 - BW / 2;
    const top = GROUND - 12 * FLOOR - 8;
    // A dim skyline either side, the city it stands in.
    setSeed(55);
    // Kept clear of the month labels on the left (they end at x ~84).
    [TEXT_EDGE, TEXT_EDGE + 20, RIGHT - 24, RIGHT - 50, RIGHT - 72].forEach((x, i) => {
      const h = 50 + Math.floor(rnd() * 90);
      rect(g, x, GROUND - h, i < 2 ? 18 : i % 2 ? 18 : 22, h, "#141418");
    });
    // The tower: antenna with its light, the body, 12 floors (January at the bottom).
    rect(g, W / 2 - 1, top - 22, 2, 16, BORDER);
    rect(g, W / 2 - 2, top - 26, 4, 4, acc);
    rect(g, BX - 4, top - 6, BW + 8, 6, BORDER);
    rect(g, BX, top, BW, GROUND - top, BODY);
    const max = Math.max(1, ...v.months);
    for (let m = 0; m < 12; m++) {
      const fy = GROUND - 8 - (m + 1) * FLOOR + 4;
      const lit = v.months[m] > 0 ? Math.max(1, Math.round((8 * v.months[m]) / max)) : 0;
      setSeed(101 + m);
      const order = Array.from({ length: 8 }, (_, i) => ({ i, o: rnd() })).sort((a, b) => a.o - b.o).map((o) => o.i);
      const on = new Set(order.slice(0, lit));
      for (let w = 0; w < 8; w++) {
        const c = on.has(w) ? (m === v.bestMonth ? acc : mix(BODY, acc, 0.55)) : "#26262c";
        rect(g, BX + 7 + w * 15, fy, 9, 8, c);
      }
      const best = m === v.bestMonth;
      text(MONTH_SHORT[m], 8, best ? acc : MUTED, { top: fy, right: BX - 10 }, "bold").draw(g);
      if (best) text(`← ${fmt(v.months[m])}`, 8, acc, { top: fy, left: BX + BW + 10 }, "bold").draw(g);
    }
    rect(g, TEXT_EDGE, GROUND, MAXW, 2, BORDER);
    foot(g, acc);
  },
};

export const totalCards = (v: View): Card[] => (v.total > 0 ? [titleCard, keysCard, graphCard, buildingCard] : []);
