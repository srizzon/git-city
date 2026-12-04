import { BORDER, CREAM, MUTED, TEXT_EDGE, W, cutTo, fmt, mix, rnd, setSeed, tr } from "../core";
import { foot, type Card } from "../cards";
import type { View } from "../view";
import { MAXW, RIGHT, cardLabel, fitIn, rect, rule, text } from "./card-kit";

// #12 Hit's share cards. Why people post it: a repo they started this year took off, and the stars
// are public proof. So every card names the repo (the story itself never does) and leads with the stars.

type Hit = NonNullable<NonNullable<View["x"]>["hit"]>;
const hitOf = (v: View) => v.x!.hit!;
const starsWord = (n: number) => (n === 1 ? tr("star", "estrela") : tr("stars", "estrelas"));
const dayWord = (n: number) => (n === 1 ? tr("day", "dia") : tr("days", "dias"));

// ─── 1. Timeline: born, the first star, the 1,000th, today. The story in four dates ───

const timelineCard: Card = {
  id: "hit-timeline",
  get name() {
    return tr("Timeline", "Linha do tempo");
  },
  draw(g, { v, acc }) {
    const h = hitOf(v);
    const L = cardLabel(tr(`My repo from ${v.year}`, `Meu repo de ${v.year}`), acc, { left: TEXT_EDGE });
    L.draw(g);
    const name = cutTo(h.repo, 16, MAXW, "bold");
    const R = text(name, fitIn(name, MAXW, [24, 20, 16], "bold"), CREAM, { top: L.bottom + 16, left: TEXT_EDGE }, "bold");
    R.draw(g);
    // Each step: its date small, what happened under it. The last one (today) is the hero.
    const steps: [string, string][] = [[h.born, tr("born", "nasceu")]];
    if (h.firstStar) steps.push([h.firstStar.date, tr(`1st star: @${cutTo(h.firstStar.login, 12, 170)}`, `1ª estrela: @${cutTo(h.firstStar.login, 12, 170)}`)]);
    if (h.k1 && h.k1Days != null && h.stars >= 1000) steps.push([h.k1, tr(`1,000 stars in ${h.k1Days} ${dayWord(h.k1Days)}`, `1.000 estrelas em ${h.k1Days} ${dayWord(h.k1Days)}`)]);
    const STEP = 56, X = TEXT_EDGE + 24;
    const num = fmt(h.stars), ns = fitIn(num, MAXW - 24, [56, 48, 40], "hero");
    const heroH = 8 + 16 + ns * 0.8 + 16 + 12;
    const blockH = steps.length * STEP + heroH;
    const y0 = Math.round(R.bottom + (488 - R.bottom - blockH) / 2);
    // The line the dots hang on, from the first dot down to today's.
    const lastY = y0 + steps.length * STEP;
    rect(g, TEXT_EDGE + 3, y0 + 4, 2, lastY - y0, BORDER);
    steps.forEach(([d, what], i) => {
      const y = y0 + i * STEP;
      rect(g, TEXT_EDGE, y, 8, 8, CREAM);
      text(d, 8, MUTED, { top: y, left: X }, "bold").draw(g);
      text(what, fitIn(what, MAXW - 24, [12, 8]), CREAM, { top: y + 16, left: X }).draw(g);
    });
    rect(g, TEXT_EDGE - 2, lastY - 2, 12, 12, acc);
    text(tr("TODAY", "HOJE"), 8, acc, { top: lastY, left: X }, "bold").draw(g);
    const big = text(num, ns, CREAM, { top: lastY + 24, left: X }, "hero");
    big.draw(g);
    text(starsWord(h.stars), 12, acc, { top: big.bottom + 16, left: X }, "bold").draw(g);
    foot(g, acc);
  },
};

// ─── 2. Chart: a star-history line from the day it was born to today ──────────────────

const chartCard: Card = {
  id: "hit-chart",
  get name() {
    return tr("Chart", "Gráfico");
  },
  draw(g, { v, acc }) {
    const h = hitOf(v);
    const L = cardLabel(tr("My repo's stars", "As estrelas do meu repo"), acc);
    L.draw(g);
    const name = cutTo(h.repo, 16, MAXW, "bold");
    const R = text(name, 16, CREAM, { top: L.bottom + 16 }, "bold");
    R.draw(g);
    // Plot box: x 40-320, from under the repo name to y 440. Only the points we know are drawn,
    // joined by straight lines: born (0), first star, 1,000th star, today.
    const X0 = TEXT_EDGE, X1 = RIGHT, YB = 440, YT = R.bottom + 104;
    const px = (d: number) => X0 + (Math.min(d, h.ageDays) / h.ageDays) * (X1 - X0);
    const py = (s: number) => YB - (s / h.stars) * (YB - YT);
    const pts: [number, number][] = [[0, 0]];
    if (h.firstDays != null) pts.push([h.firstDays, 1]);
    if (h.k1Days != null && h.stars >= 1000) pts.push([h.k1Days, 1000]);
    pts.push([h.ageDays, h.stars]);
    // Grid: quarter lines, the axis, the area under the line.
    for (let k = 1; k <= 3; k++) rect(g, X0, Math.round(YB - (k / 4) * (YB - YT)), MAXW, 1, "#1a1a1f");
    for (let x = X0; x < X1; x++) {
      const d = ((x - X0) / (X1 - X0)) * h.ageDays;
      let i = 0;
      while (i < pts.length - 2 && pts[i + 1][0] < d) i++;
      const [d0, s0] = pts[i], [d1, s1] = pts[i + 1];
      const s = d1 === d0 ? s1 : s0 + ((d - d0) / (d1 - d0)) * (s1 - s0);
      const y = py(s);
      rect(g, x, y, 1, YB - y, acc, 0.14);
      rect(g, x, y - 1.5, 1, 3, acc);
    }
    rule(g, YB, BORDER);
    // The two marks that matter: the 1,000th star and today.
    if (h.k1Days != null && h.stars >= 1000) {
      const kx = px(h.k1Days), ky = py(1000);
      rect(g, kx - 3, ky - 3, 6, 6, CREAM);
      const t1 = text(tr(`1,000 in ${h.k1Days} ${dayWord(h.k1Days)}`, `1.000 em ${h.k1Days} ${dayWord(h.k1Days)}`), 12, CREAM, { top: ky + 12, left: kx + 12 }, "bold");
      t1.draw(g);
    }
    const ex = px(h.ageDays), ey = py(h.stars);
    rect(g, ex - 4, ey - 4, 8, 8, acc);
    const big = text(fmt(h.stars), fitIn(fmt(h.stars), 200, [40, 32], "hero"), CREAM, { top: YT - 80 }, "hero");
    big.draw(g);
    text(starsWord(h.stars), 12, acc, { top: big.bottom + 8 }, "bold").draw(g);
    text(h.born, 8, MUTED, { top: YB + 12, left: X0 }, "bold").draw(g);
    text(tr("TODAY", "HOJE"), 8, MUTED, { top: YB + 12, right: X1 }, "bold").draw(g);
    foot(g, acc);
  },
};

// ─── 3. Forks: a Git City block where every building is a fork, the original in front ─

const forksCard: Card = {
  id: "hit-forks",
  get name() {
    return tr("Forks", "Forks");
  },
  draw(g, { v, acc }) {
    const h = hitOf(v);
    const L = cardLabel(tr("My code lives in", "Meu código mora em"), acc);
    L.draw(g);
    const num = text(fmt(h.forks), fitIn(fmt(h.forks), MAXW, [72, 64, 56, 48], "hero"), CREAM, { top: L.bottom + 32 }, "hero");
    num.draw(g);
    const w = text(h.forks === 1 ? tr("account", "conta") : tr("accounts", "contas"), 16, acc, { top: num.bottom + 16 }, "bold");
    w.draw(g);
    // Rows of small buildings seen from the street, each one a fork. The back row takes the
    // remainder, centred. Past 8 rows, one building stands for several forks.
    const BW = 4, GAP = 1, PER_ROW = Math.floor((MAXW + GAP) / (BW + GAP)), MAX_ROWS = 8, DEPTH = 14;
    const per = Math.max(1, Math.ceil(h.forks / (PER_ROW * MAX_ROWS)));
    const n = Math.ceil(h.forks / per);
    const rows = Math.ceil(n / PER_ROW);
    const GROUND = 456;
    setSeed(31);
    for (let r = 0; r < rows; r++) {
      // r = 0 is the back row.
      const base = GROUND - (rows - 1 - r) * DEPTH;
      const inRow = r === 0 ? n - (rows - 1) * PER_ROW : PER_ROW;
      const x0 = TEXT_EDGE + Math.round(((PER_ROW - inRow) * (BW + GAP)) / 2);
      // Back rows taller and lighter, front rows short and dark: the block reads as a skyline in depth.
      const k = rows === 1 ? 1 : r / (rows - 1); // 0 back .. 1 front
      const tone = mix("#1e1e24", acc, 0.75 - 0.5 * k);
      for (let i = 0; i < inRow; i++) {
        const bh = Math.round(12 + (1 - k) * 28 + rnd() * 16);
        const c = mix(tone, "#0d0d0f", rnd() * 0.25);
        rect(g, x0 + i * (BW + GAP), base - bh, BW + GAP, bh, c);
        if (rnd() < 0.5) rect(g, x0 + i * (BW + GAP) + 1, base - bh + 3, 1, 1, mix(c, CREAM, 0.5));
      }
    }
    const top = GROUND - (rows - 1) * DEPTH - 56;
    // The original: a taller tower in the accent, standing in front, with its name.
    const TW = 20, TH = GROUND - top + 36, TX = W / 2 - TW / 2;
    rect(g, TX - 4, GROUND - TH - 4, TW + 8, TH + 4, "#0d0d0f");
    rect(g, TX, GROUND - TH, TW, TH, acc);
    for (let y = GROUND - TH + 6; y < GROUND - 6; y += 8) {
      rect(g, TX + 4, y, 4, 4, "#0d0d0f");
      rect(g, TX + 12, y, 4, 4, "#0d0d0f");
    }
    rect(g, TEXT_EDGE, GROUND, MAXW, 2, BORDER);
    text(cutTo(h.repo, 8, MAXW, "bold"), 8, acc, { top: GROUND - TH - 20 }, "bold").draw(g);
    const cap = per === 1 ? tr(`each building is a fork of ${cutTo(h.repo, 8, 120)}`, `cada prédio é um fork de ${cutTo(h.repo, 8, 120)}`) : tr(`each building, ${per} forks`, `cada prédio, ${per} forks`);
    text(cap, 8, MUTED, { top: GROUND + 16 }, "bold").draw(g);
    foot(g, acc);
  },
};

// ─── 4. Sky: one dot per person who starred it ────────────────────────────────────────

const skyCard: Card = {
  id: "hit-sky",
  get name() {
    return tr("Sky", "Céu");
  },
  draw(g, { v, acc }) {
    const h: Hit = hitOf(v);
    const L = cardLabel(cutTo(h.repo, 12, MAXW), acc);
    L.draw(g);
    const num = text(fmt(h.stars), fitIn(fmt(h.stars), MAXW, [64, 56, 48], "hero"), CREAM, { top: L.bottom + 32 }, "hero");
    num.draw(g);
    const w = text(tr(`people starred it in ${v.year}`, `pessoas deram estrela em ${v.year}`), 12, acc, { top: num.bottom + 16 }, "bold");
    w.draw(g);
    // The field: 2-unit dots on a 3-unit step across the grid, filled row by row. Past what fits,
    // each dot stands for more than one person, and the caption says how many.
    const FY = w.bottom + 32, FB = 440, STEP = 3;
    const cols = Math.floor((MAXW + 1) / STEP), rows = Math.floor((FB - FY + 1) / STEP);
    const per = Math.max(1, Math.ceil(h.stars / (cols * rows)));
    const n = Math.ceil(h.stars / per);
    setSeed(7);
    for (let i = 0; i < n; i++) {
      const x = TEXT_EDGE + (i % cols) * STEP, y = FY + Math.floor(i / cols) * STEP;
      const r = rnd();
      rect(g, x, y, 2, 2, i === 0 ? CREAM : mix("#1e1e24", acc, r < 0.08 ? 1 : 0.35 + r * 0.4));
    }
    const lastY = FY + Math.floor((n - 1) / cols) * STEP + 2;
    const cap = per === 1 ? tr("one dot, one person", "cada ponto é uma pessoa") : tr(`one dot, ${per} people`, `cada ponto, ${per} pessoas`);
    text(cap, 8, MUTED, { top: lastY + 16, left: TEXT_EDGE }, "bold").draw(g);
    if (h.firstStar) text(tr(`the first: @${cutTo(h.firstStar.login, 8, 100, "bold")}`, `o 1º: @${cutTo(h.firstStar.login, 8, 100, "bold")}`), 8, CREAM, { top: lastY + 16, right: RIGHT }, "bold").draw(g);
    foot(g, acc);
  },
};

export const hitCards = (v: View): Card[] => (v.x?.hit ? [timelineCard, chartCard, ...(v.x.hit.forks >= 5 ? [forksCard] : []), skyCard] : []);
