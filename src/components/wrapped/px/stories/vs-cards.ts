import { BORDER, CREAM, MONTH_SHORT, MUTED, SAFE_B, TEXT_EDGE, W, fmt, ramp, towerAt, tr } from "../core";
import { foot, type Card } from "../cards";
import { compact, vsResult, type WrappedData } from "@/lib/wrapped-shared";
import { MAXW, RIGHT, cardLabel, face, fitIn, framedFace, pixFace, rect, text, widthOf } from "./card-kit";

// Head to head's share cards: two devs' years side by side. Why people post it: a friendly
// rivalry with a score. Every card shows both faces, so it reads alone in a feed.

const LOSE = "#3a3a44";
const year = (x: WrappedData) => x.year;

/** The string cut with an ellipsis so it fits `room` at `size`. */
function clip(str: string, size: number, room: number, font: "pixel" | "bold" = "pixel") {
  if (widthOf(str, size, font) <= room) return str;
  let s = str;
  while (s.length > 1 && widthOf(s + "…", size, font) > room) s = s.slice(0, -1);
  return s + "…";
}

/** "@x takes it" in the card's language; "Dead even" on a tie. */
export function vsHeadline(x: WrappedData, y: WrappedData) {
  const { winner } = vsResult(x, y);
  if (winner === null) return tr("Dead even", "Empate");
  const w = winner === 0 ? x.login : y.login;
  return tr(`@${w} takes it`, `@${w} leva essa`);
}

/** A number with its noun on the same line, bottoms aligned, centred on `cx`. */
function hero(g: CanvasRenderingContext2D, n: string, noun: string, top: number, cx: number, ink: string, acc: string, size = 40) {
  const nounSize = Math.max(12, Math.round(size * 0.4));
  const a = text(n, size, ink, { top, left: 0 }, "bold");
  const probe = text(noun, nounSize, acc, { top: 0, left: 0 }, "bold");
  const w = a.right - a.left + 8 + (probe.right - probe.left);
  const left = cx - w / 2;
  const big = text(n, size, ink, { top, left }, "bold");
  big.draw(g);
  text(noun, nounSize, acc, { top: big.bottom - (probe.bottom - probe.top), left: big.right + 8 }, "bold").draw(g);
  return big.bottom;
}

export function vsCards(x: WrappedData, y: WrappedData): Card[] {
  const fx = face(x.avatarUrl), fy = face(y.avatarUrl);
  const ready = Promise.all([fx.ready, fy.ready]);
  const res = vsResult(x, y);
  const imgs = [fx, fy];
  const devs = [x, y];

  // ─── 1. Score: both faces, the winner framed, the score between them, the four rows ───
  const score: Card = {
    id: "vs-score",
    get name() {
      return tr("Score", "Placar");
    },
    ready,
    draw(g, { acc }) {
      const L = cardLabel(tr(`Head to head · ${year(x)}`, `Frente a frente · ${year(x)}`), acc);
      L.draw(g);
      const F = 72, FY = L.bottom + 32;
      const lefts = [TEXT_EDGE + 8, RIGHT - 8 - F];
      devs.forEach((d, i) => {
        framedFace(g, imgs[i].img, lefts[i], FY, F, res.winner === i ? acc : BORDER);
        text(clip("@" + d.login, 12, F + 40), 12, res.winner === i ? CREAM : MUTED, { top: FY + F + 16, cx: lefts[i] + F / 2 }).draw(g);
      });
      text("VS", 16, MUTED, { top: FY + F / 2 - 6 }, "bold").draw(g);
      // The score reads left to right like the faces.
      const s = text(`${res.wins[0]}-${res.wins[1]}`, 64, acc, { top: FY + F + 16 + 8 + 32 }, "bold");
      s.draw(g);
      const h = vsHeadline(x, y);
      const head = text(h, fitIn(h, MAXW, [16, 12], "bold"), CREAM, { top: s.bottom + 16 }, "bold");
      head.draw(g);
      const rows: [string, (d: WrappedData) => number, (n: number) => string][] = [
        [tr("Contributions", "Contribuições"), (d) => d.contributions, (n) => (n >= 100000 ? compact(n) : fmt(n))],
        [tr("Longest streak", "Maior streak"), (d) => d.longestStreak, (n) => `${n}d`],
        [tr("Active days", "Dias ativos"), (d) => d.activeDays, (n) => String(n)],
        [tr("Stars", "Estrelas"), (d) => d.stars, (n) => (n >= 10000 ? compact(n) : fmt(n))],
      ];
      let ry = head.bottom + 32;
      rows.forEach(([label, get, show]) => {
        const p = get(x), q = get(y);
        text(show(p), 16, p > q ? acc : p < q ? MUTED : CREAM, { top: ry, left: TEXT_EDGE }, "bold").draw(g);
        text(label, 12, MUTED, { top: ry + 2 }).draw(g);
        text(show(q), 16, q > p ? acc : q < p ? MUTED : CREAM, { top: ry, right: RIGHT }, "bold").draw(g);
        ry += 30;
      });
      foot(g, acc);
    },
  };

  // ─── 2. Buildings: their two Git City towers, height by contributions ───────────────
  const towers: Card = {
    id: "vs-towers",
    get name() {
      return tr("Buildings", "Prédios");
    },
    ready,
    draw(g, { acc }) {
      const L = cardLabel(tr(`Who built more in ${year(x)}`, `Quem construiu mais em ${year(x)}`), acc);
      L.draw(g);
      const GROUND = SAFE_B - 14 - 32 - 56;
      const top = L.bottom + 32 + 40 + 8 + 8;
      const maxH = GROUND - top;
      const most = Math.max(1, x.contributions, y.contributions);
      const TW = 88, cxs = [TEXT_EDGE + 70, RIGHT - 70];
      rect(g, TEXT_EDGE, GROUND, MAXW, 3, BORDER);
      devs.forEach((d, i) => {
        const h = Math.max(24, Math.round((maxH * d.contributions) / most));
        const won = d.contributions >= (i === 0 ? y : x).contributions;
        const bx = cxs[i] - TW / 2;
        towerAt(g, bx, GROUND, TW, h, won ? acc : CREAM, { lit: won ? 0.7 : 0.3, sd: i });
        framedFace(g, imgs[i].img, cxs[i] - 20, GROUND - h - 8 - 40, 40, won ? acc : BORDER);
        const n = fmt(d.contributions);
        const big = text(n, fitIn(n, 136, [24, 16], "bold"), won ? CREAM : MUTED, { top: GROUND + 24, cx: cxs[i] }, "bold");
        big.draw(g);
        text(clip("@" + d.login, 12, 136), 12, MUTED, { top: big.bottom + 12, cx: cxs[i] }).draw(g);
      });
      foot(g, acc);
    },
  };

  // ─── 3. Month by month: mirrored bars, each month's winner lit ──────────────────────
  const months: Card = {
    id: "vs-months",
    get name() {
      return tr("Month by month", "Mês a mês");
    },
    ready,
    draw(g, { acc }) {
      const L = cardLabel(tr(`${year(x)}, month by month`, `${year(x)}, mês a mês`), acc);
      L.draw(g);
      const HY = L.bottom + 32;
      devs.forEach((d, i) => {
        const fxp = i === 0 ? TEXT_EDGE : RIGHT - 24;
        pixFace(g, imgs[i].img, fxp, HY, 24);
        const name = clip("@" + d.login, 12, 104);
        text(name, 12, CREAM, i === 0 ? { top: HY + 8, left: TEXT_EDGE + 32 } : { top: HY + 8, right: RIGHT - 32 }).draw(g);
      });
      const top = HY + 24 + 24, RH = 22, BH = 12, MID = W / 2, GAP = 22, MAXB = MID - GAP - TEXT_EDGE;
      const most = Math.max(1, ...x.months, ...y.months);
      const won = [0, 0];
      for (let m = 0; m < 12; m++) {
        const ry = top + m * RH;
        const p = x.months[m] ?? 0, q = y.months[m] ?? 0;
        if (p > q) won[0]++;
        else if (q > p) won[1]++;
        const lp = Math.round((MAXB * p) / most), lq = Math.round((MAXB * q) / most);
        rect(g, MID - GAP - lp, ry, lp, BH, p > q ? acc : LOSE);
        rect(g, MID + GAP, ry, lq, BH, q > p ? acc : LOSE);
        text(MONTH_SHORT[m].slice(0, 3), 12, MUTED, { top: ry + 2 }).draw(g);
      }
      const lead = won[0] === won[1] ? null : won[0] > won[1] ? 0 : 1;
      const line = lead === null
        ? tr(`${won[0]} months each`, `${won[0]} meses cada`)
        : tr(`@${devs[lead].login} took ${won[lead]} of 12 months`, `@${devs[lead].login} levou ${won[lead]} de 12 meses`);
      text(line, fitIn(line, MAXW, [16, 12], "bold"), CREAM, { top: top + 12 * RH + 16 }, "bold").draw(g);
      foot(g, acc);
    },
  };

  // ─── 4. Active days: their two contribution graphs, one above the other ─────────────
  const days: Card = {
    id: "vs-days",
    get name() {
      return tr("Active days", "Dias ativos");
    },
    ready,
    draw(g, { acc }) {
      const L = cardLabel(tr(`Days on GitHub in ${year(x)}`, `Dias no GitHub em ${year(x)}`), acc);
      L.draw(g);
      const jan1 = (new Date(Date.UTC(year(x), 0, 1)).getUTCDay() + 6) % 7;
      const C = 5, cols = 53, GX = TEXT_EDGE + (MAXW - cols * C) / 2;
      const R = ramp(acc);
      let y0 = L.bottom + 32;
      devs.forEach((d, i) => {
        pixFace(g, imgs[i].img, TEXT_EDGE, y0, 24);
        text(clip("@" + d.login, 12, MAXW - 32), 12, CREAM, { top: y0 + 8, left: TEXT_EDGE + 32 }).draw(g);
        const other = devs[1 - i];
        const b = hero(g, fmt(d.activeDays), d.activeDays === 1 ? tr("day", "dia") : tr("days", "dias"), y0 + 24 + 24, W / 2, d.activeDays >= other.activeDays ? CREAM : MUTED, acc);
        const gy = b + 24;
        d.grid.forEach((lv, doy) => {
          const k = jan1 + doy;
          rect(g, GX + Math.floor(k / 7) * C, gy + (k % 7) * C, C - 1, C - 1, R[lv] ?? R[0]);
        });
        y0 = gy + 7 * C + 40;
      });
      foot(g, acc);
    },
  };

  return [score, towers, months, days];
}
