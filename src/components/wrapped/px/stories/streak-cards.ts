import { BORDER, CREAM, MONTH_NAMES, MUTED, SAFE_T, TEXT_EDGE, W, fmt, mix, tr } from "../core";
import { foot, type Card } from "../cards";
import type { View } from "../view";
import { MAXW, cardLabel, fitIn, rect, text } from "./card-kit";
import { runOf } from "./streak-snake";

// #17 Streak's share cards. Why people post it: discipline, out loud. Days in a row is a number every
// dev reads at once, so each card wraps it in an object they already know: a snake game, a wall
// calendar crossed out, the factory "days without an accident" sign, a streak flame.

const INK = "#0d0d0f";
const dayWord = (n: number) => (n === 1 ? tr("day", "dia") : tr("days", "dias"));
/** Draws a bitmap ('#' = a, 'o' = b), `u` units a pixel, top left at x, y. */
function bitmap(g: CanvasRenderingContext2D, rows: string[], x: number, y: number, u: number, a: string, b: string) {
  rows.forEach((r, j) => [...r].forEach((ch, i) => ch !== "." && rect(g, x + i * u, y + j * u, u, u, ch === "#" ? a : b)));
}

// ─── 1. Snake: the story's snake, frozen as a phone game screen with the score ───────

const snakeCard: Card = {
  id: "streak-snake",
  get name() {
    return tr("Snake", "Cobrinha");
  },
  draw(g, { v, acc }) {
    const R = runOf(v);
    const L = cardLabel(tr(`My longest streak of ${v.year}`, `Minha maior streak de ${v.year}`), acc);
    L.draw(g);
    // The screen: an LCD tinted with the accent, the score bar on top, the snake coiled inside.
    const SX = TEXT_EDGE, SY = L.bottom + 32, SW = MAXW, SH = 256;
    const LCD = mix(acc, "#d8e0c0", 0.35), PIX = mix(INK, acc, 0.15);
    rect(g, SX - 8, SY - 8, SW + 16, SH + 16, BORDER);
    rect(g, SX, SY, SW, SH, LCD);
    text(tr(`SCORE ${fmt(R.N)}`, `PONTOS ${fmt(R.N)}`), 12, PIX, { top: SY + 12, left: SX + 12 }, "bold").draw(g);
    text(R.running ? tr("PLAYING", "JOGANDO") : "GAME OVER", 12, PIX, { top: SY + 12, right: SX + SW - 12 }, "bold").draw(g);
    rect(g, SX + 8, SY + 32, SW - 16, 2, PIX);
    // Board: cells on a grid, the snake laid out back and forth from the bottom left.
    const BX = SX + 12, BY = SY + 44, BW = SW - 24, BH = SH - 56;
    const C = Math.max(6, Math.min(16, Math.floor(Math.sqrt((BW * BH) / (2.2 * R.N)))));
    const cols = Math.floor(BW / C), rows = Math.floor(BH / C);
    const n = Math.min(R.N, Math.floor(cols / 2) * rows);
    // Every other column is a lane, so the coil reads as a body with gaps.
    const lanes = Math.floor(cols / 2);
    const cells: [number, number][] = [];
    for (let k = 0; k < n; k++) {
      const lane = Math.floor(k / rows), i = k % rows;
      const row = lane % 2 === 0 ? rows - 1 - i : i;
      cells.push([lane * 2, row]);
      if (i === rows - 1 && k + 1 < n && lane + 1 < lanes) cells.push([lane * 2 + 1, row]);
    }
    cells.forEach(([cx, cy]) => rect(g, BX + cx * C + 1, BY + cy * C + 1, C - 2, C - 2, PIX));
    const [hx, hy] = cells[cells.length - 1];
    rect(g, BX + hx * C, BY + hy * C, C, C, PIX);
    rect(g, BX + hx * C + 2, BY + hy * C + 2, 2, 2, LCD);
    // A running streak has food ahead of it.
    if (R.running) rect(g, BX + Math.min(cols - 1, hx + 2) * C + 2, BY + hy * C + 2, C - 4, C - 4, PIX);
    const by = SY + SH + 8 + 24;
    const big = text(`${fmt(R.N)} ${dayWord(R.N)}`, fitIn(`${fmt(R.N)} ${dayWord(R.N)}`, MAXW, [32, 24, 20], "bold"), CREAM, { top: by }, "bold");
    big.draw(g);
    text(R.dates, 12, MUTED, { top: big.bottom + 16 }).draw(g);
    foot(g, acc);
  },
};

// ─── 2. Calendar: the months the streak ran through, every day of it crossed out ─────

const calendarCard: Card = {
  id: "streak-calendar",
  get name() {
    return tr("Calendar", "Calendário");
  },
  draw(g, { v, acc }) {
    const R = runOf(v);
    const to = R.from + R.N - 1;
    const L = cardLabel(tr("Don't break the chain", "Não quebre a corrente"), acc);
    L.draw(g);
    // The months touched, as small calendars (Mon first), in a grid that fits them all.
    const d0 = new Date(Date.UTC(v.year, 0, 1 + R.from)), d1 = new Date(Date.UTC(v.year, 0, 1 + to));
    const months: number[] = [];
    for (let m = d0.getUTCMonth(); m <= d1.getUTCMonth(); m++) months.push(m);
    const per = months.length <= 3 ? months.length : months.length <= 6 ? 3 : 4;
    const rowsOfMonths = Math.ceil(months.length / per);
    const GAP = 12, MW = (MAXW - (per - 1) * GAP) / per, CELL = Math.floor(MW / 7);
    const MH = 16 + 6 * CELL;
    const NS = fitIn(fmt(R.N), MAXW, [64, 56, 48], "hero");
    const probe = text(fmt(R.N), NS, CREAM, { top: 0 }, "hero");
    const calH = rowsOfMonths * MH + (rowsOfMonths - 1) * 16;
    const blockH = probe.bottom + 16 + 16 + 40 + calH;
    const ny = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
    const num = text(fmt(R.N), NS, CREAM, { top: ny }, "hero");
    num.draw(g);
    const unit = text(tr(`${dayWord(R.N)} in a row`, `${dayWord(R.N)} seguidos`), 16, acc, { top: num.bottom + 16 }, "bold");
    unit.draw(g);
    const gy = unit.bottom + 40;
    months.forEach((m, k) => {
      const mx = TEXT_EDGE + (k % per) * (MW + GAP), my = gy + Math.floor(k / per) * (MH + 16);
      text(MONTH_NAMES[m].slice(0, 3).toUpperCase(), 8, MUTED, { top: my, left: mx }, "bold").draw(g);
      const first = new Date(Date.UTC(v.year, m, 1));
      const lead = (first.getUTCDay() + 6) % 7, len = new Date(Date.UTC(v.year, m + 1, 0)).getUTCDate();
      const doy0 = Math.round((first.getTime() - Date.UTC(v.year, 0, 1)) / 864e5);
      for (let d = 0; d < len; d++) {
        const c = lead + d, x = mx + (c % 7) * CELL, y = my + 16 + Math.floor(c / 7) * CELL;
        const doy = doy0 + d;
        const inRun = doy >= R.from && doy <= to;
        rect(g, x, y, CELL - 2, CELL - 2, inRun ? mix("#1e1e24", acc, 0.25) : "#1a1a1f");
        if (inRun) {
          // An X across the day.
          const s = CELL - 2;
          for (let i = 0; i < s; i += Math.max(1, Math.floor(s / 6))) {
            rect(g, x + i, y + i, Math.max(1, s / 6), Math.max(1, s / 6), acc);
            rect(g, x + s - i - s / 6, y + i, Math.max(1, s / 6), Math.max(1, s / 6), acc);
          }
        }
      }
    });
    foot(g, acc);
  },
};

// ─── 3. Sign: the factory "days without an accident" board ───────────────────────────

const signCard: Card = {
  id: "streak-sign",
  get name() {
    return tr("Sign", "Placa");
  },
  draw(g, { v, acc }) {
    const R = runOf(v);
    const PH = 300, PY = Math.round(SAFE_T + (488 - SAFE_T - PH - 40) / 2), PX0 = TEXT_EDGE, PW = MAXW;
    // Hazard stripes around a cream board.
    rect(g, PX0, PY, PW, PH, acc);
    for (let y = 0; y < PH; y += 4) for (let x = 0; x < PW; x += 4) if (((x + y) / 4) % 6 < 3) rect(g, PX0 + x, PY + y, 4, 4, INK);
    const IN = 16;
    rect(g, PX0 + IN, PY + IN, PW - 2 * IN, PH - 2 * IN, CREAM);
    const cx = W / 2;
    const top = text(R.running ? tr("IT HAS BEEN", "ESTAMOS HÁ") : tr(`${v.year} RECORD`, `RECORDE DE ${v.year}`), 12, INK, { top: PY + IN + 24, cx }, "bold");
    top.draw(g);
    // The count in flip panels, one per digit.
    const digits = String(R.N);
    const DW = digits.length > 3 ? 44 : 56, DH = 80, DG = 6;
    const dx0 = cx - (digits.length * DW + (digits.length - 1) * DG) / 2, dy = top.bottom + 24;
    [...digits].forEach((ch, i) => {
      const x = dx0 + i * (DW + DG);
      rect(g, x, dy, DW, DH, INK);
      rect(g, x, dy + DH / 2 - 1, DW, 2, "#2a2a30");
      const t = text(ch, 56, CREAM, { top: 0, cx: 0 }, "hero");
      text(ch, 56, CREAM, { top: dy + DH / 2 - (t.bottom - t.top) / 2, cx: x + DW / 2 }, "hero").draw(g);
    });
    const w1 = tr("DAYS WITHOUT", "DIAS SEM PULAR"), w2 = tr("MISSING A COMMIT", "UM COMMIT");
    const ws = Math.min(fitIn(w1, PW - 64, [20, 16, 12], "bold"), fitIn(w2, PW - 64, [20, 16, 12], "bold"));
    const l1 = text(w1, ws, INK, { top: dy + DH + 24, cx }, "bold");
    l1.draw(g);
    const l2 = text(w2, ws, INK, { top: l1.bottom + 8, cx }, "bold");
    l2.draw(g);
    text(R.dates, 8, mix(INK, CREAM, 0.45), { top: PY + PH - IN - 24, cx }, "bold").draw(g);
    // Posts holding the board up.
    rect(g, PX0 + 40, PY + PH, 8, 40, BORDER);
    rect(g, PX0 + PW - 48, PY + PH, 8, 40, BORDER);
    foot(g, acc);
  },
};

// ─── 4. Flame: a pixel streak flame with the count under it ──────────────────────────

const FLAME = [
  ".....#......",
  ".....##.....",
  "....###.....",
  "....####..#.",
  "...#####.##.",
  "...########.",
  "..#########.",
  ".##########.",
  ".####oo####.",
  "####oooo####",
  "###oooooo###",
  "###oooooo###",
  ".##oooooo##.",
  "..##oooo##..",
  "...######...",
];

const flameCard: Card = {
  id: "streak-flame",
  get name() {
    return tr("Flame", "Chama");
  },
  draw(g, { v, acc }) {
    const R = runOf(v);
    const L = cardLabel(tr(`My ${v.year} streak`, `Minha streak de ${v.year}`), acc);
    L.draw(g);
    const U = 10, FW = 12 * U, FH = FLAME.length * U;
    const ns = fitIn(fmt(R.N), MAXW, [96, 88, 72], "hero");
    const probe = text(fmt(R.N), ns, CREAM, { top: 0 }, "hero");
    const blockH = FH + 32 + probe.bottom + 16 + 16 + 32 + 12;
    const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
    bitmap(g, FLAME, W / 2 - FW / 2, y0, U, acc, CREAM);
    const num = text(fmt(R.N), ns, CREAM, { top: y0 + FH + 32 }, "hero");
    num.draw(g);
    const u = text(tr(`${dayWord(R.N)} in a row`, `${dayWord(R.N)} seguidos`), 16, acc, { top: num.bottom + 16 }, "bold");
    u.draw(g);
    text(R.verdict, 12, MUTED, { top: u.bottom + 32 }).draw(g);
    foot(g, acc);
  },
};

export const streakCards = (v: View): Card[] => (v.streak && v.streak.n >= 2 ? [snakeCard, calendarCard, signCard, flameCard] : []);
