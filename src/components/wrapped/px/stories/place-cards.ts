import { CREAM, MUTED, TEXT_EDGE, mix, tr } from "../core";
import { foot, type Card } from "../cards";
import type { View } from "../view";
import { MAXW, RIGHT, cardLabel, fitIn, rect, text, type Txt } from "./card-kit";
import { fitLines } from "./helpers-c";
import { RH, makeRoom, placeOf } from "./place";

// #16 Coding place's share cards. Why people post it: it's who they are ("I'm a 5 PM coder"). The room
// is the story's own scene; the hour and the day are drawn from the dev's commits and contributions.

const INK = "#0d0d0f";
const EN_DAY = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
const PT_DAY = ["SEGUNDA", "TERÇA", "QUARTA", "QUINTA", "SEXTA", "SÁBADO", "DOMINGO"];
const EN_D = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
const PT_D = ["SEG", "TER", "QUA", "QUI", "SEX", "SÁB", "DOM"];
/** The story speaks to "you"; a card is the dev talking, so its verdict is in the first person. */
const meVerdict = (s: string) => s.replace("Not you.", "Not me.").replace("Você não.", "Eu não.");
const hourBig = (h: number) => tr(h === 0 ? "12 AM" : h < 12 ? `${h} AM` : h === 12 ? "12 PM" : `${h - 12} PM`, `${h}h`);

/** Lines stacked from `top`, 8 apart, centred or flush left. */
function lines(str: string, room: number, fits: [number, number][], color: string, top: number, pos: { left?: number } = {}): Txt[] {
  const f = fitLines(str, room, fits, "bold");
  return f.lines.map((l, i) => text(l, f.size, color, { top: top + i * (f.size + 8), ...pos }, "bold"));
}
const last = (t: Txt[]) => t[t.length - 1];

// ─── 1. Desk: the story's room, the place's name over it, the verdict under it ────────

const deskCard: Card = {
  id: "place-desk",
  get name() {
    return tr("Desk", "Mesa");
  },
  draw(g, { v, acc }) {
    const p = placeOf(v);
    const L = cardLabel(tr("My coding place", "Meu lugar de codar"), acc);
    L.draw(g);
    const ti = lines(p.title, MAXW, [[20, 2], [16, 2]], CREAM, L.bottom + 32);
    ti.forEach((t) => t.draw(g));
    const ry = last(ti).bottom + 32;
    const room = makeRoom(p, ry);
    const ang = (((p.hour ?? 9) % 12) / 12) * Math.PI * 2;
    room.draw(g, 10, { on: [1, 1, 1, 1, 1], clock: { ...room.clock, ang } });
    const vd = meVerdict(p.verdict);
    text(vd, fitIn(vd, MAXW, [16, 12], "bold"), acc, { top: ry + RH + 32 }, "bold").draw(g);
    foot(g, acc);
  },
};

// ─── 2. Hours: the peak hour huge, the day's 24 hours of commits under it ─────────────

const hoursCard: Card = {
  id: "place-hours",
  get name() {
    return tr("Hours", "Horas");
  },
  draw(g, { v, acc }) {
    const hs = v.x!.hours!;
    const peak = hs.indexOf(Math.max(...hs));
    const L = cardLabel(tr(`My commits by hour, ${v.year}`, `Meus commits por hora, ${v.year}`), acc, { left: TEXT_EDGE });
    L.draw(g);
    const big = hourBig(peak);
    const m = text(big, 96, CREAM, { top: 0, left: 0 }, "hero");
    const CH = 128, blockH = m.bottom - m.top + 16 + 12 + 40 + CH + 12 + 8;
    const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
    const h = text(big, fitIn(big, MAXW, [96, 72], "hero"), CREAM, { top: y0 - m.top, left: TEXT_EDGE }, "hero");
    h.draw(g);
    const c = text(tr("when I commit the most", "quando eu mais commito"), 12, acc, { top: h.bottom + 16, left: TEXT_EDGE });
    c.draw(g);
    // 24 bars, midnight to 11 PM, each as tall as that hour's commits; the peak in the accent.
    const top = c.bottom + 40, base = top + CH, max = Math.max(...hs) || 1;
    const step = MAXW / 24, bw = Math.floor(step) - 3;
    hs.forEach((n, i) => {
      const bh = n ? Math.max(4, Math.round((CH * n) / max)) : 2;
      rect(g, Math.round(TEXT_EDGE + i * step), base - bh, bw, bh, i === peak ? acc : n ? mix(acc, INK, 0.7) : "#2a2a30");
    });
    [0, 6, 12, 18].forEach((k) => text(hourBig(k), 8, MUTED, { top: base + 12, left: Math.round(TEXT_EDGE + k * step) }).draw(g));
    foot(g, acc);
  },
};

// ─── 3. Week: the busiest weekday's name, the seven days of contributions under it ───

const weekCard: Card = {
  id: "place-week",
  get name() {
    return tr("Week", "Semana");
  },
  draw(g, { v, acc }) {
    const wk = v.week;
    const day = wk.indexOf(Math.max(...wk));
    const L = cardLabel(tr(`My week in ${v.year}`, `Minha semana em ${v.year}`), acc, { left: TEXT_EDGE });
    L.draw(g);
    const name = tr(EN_DAY[day], PT_DAY[day]);
    const ns = fitIn(name, MAXW, [56, 48, 40, 32], "hero");
    const m = text(name, ns, CREAM, { top: 0, left: 0 }, "hero");
    const CH = 176, blockH = m.bottom - m.top + 16 + 12 + 40 + CH + 12 + 8;
    const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
    const n = text(name, ns, CREAM, { top: y0 - m.top, left: TEXT_EDGE }, "hero");
    n.draw(g);
    const c = text(tr("my day with the most contributions", "meu dia com mais contribuições"), 12, acc, { top: n.bottom + 16, left: TEXT_EDGE });
    c.draw(g);
    // Seven columns, Monday first, each as tall as that weekday's contributions.
    const top = c.bottom + 40, base = top + CH, max = Math.max(...wk) || 1;
    const step = (MAXW + 8) / 7, bw = Math.round(step) - 8;
    wk.forEach((x, i) => {
      const bh = x ? Math.max(4, Math.round((CH * x) / max)) : 2;
      const bx = Math.round(TEXT_EDGE + i * step);
      rect(g, bx, base - bh, bw, bh, i === day ? acc : mix(acc, INK, 0.7));
      text(tr(EN_D[i], PT_D[i]), 8, i === day ? acc : MUTED, { top: base + 12, cx: bx + bw / 2 }, "bold").draw(g);
    });
    foot(g, acc);
  },
};

// ─── 4. Periods: the part of the day with the most commits, the four parts ranked ───

const PERIODS: [string, string, number][] = [
  ["NIGHT", "MADRUGADA", 0],
  ["MORNING", "MANHÃ", 6],
  ["AFTERNOON", "TARDE", 12],
  ["EVENING", "NOITE", 18],
];

const periodsCard: Card = {
  id: "place-periods",
  get name() {
    return tr("Periods", "Períodos");
  },
  draw(g, { v, acc }) {
    const hs = v.x!.hours!;
    const sum = hs.reduce((a, b) => a + b, 0) || 1;
    const ps = PERIODS.map(([en, pt, h0]) => ({ name: tr(en, pt), h0, pct: Math.round((100 * hs.slice(h0, h0 + 6).reduce((a, b) => a + b, 0)) / sum) }));
    const best = ps.reduce((a, b) => (b.pct > a.pct ? b : a));
    const L = cardLabel(tr(`My commits by time of day, ${v.year}`, `Meus commits por período, ${v.year}`), acc, { left: TEXT_EDGE });
    L.draw(g);
    const ns = fitIn(best.name, MAXW, [56, 48, 40, 32], "hero");
    const m = text(best.name, ns, CREAM, { top: 0, left: 0 }, "hero");
    const RH = 44, blockH = m.bottom - m.top + 16 + 12 + 40 + 4 * RH - 20;
    const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
    const n = text(best.name, ns, CREAM, { top: y0 - m.top, left: TEXT_EDGE }, "hero");
    n.draw(g);
    const end = best.h0 + 6 === 24 ? 0 : best.h0 + 6;
    const c = text(tr(`${best.pct}% of my commits, ${hourBig(best.h0)} to ${hourBig(end)}`, `${best.pct}% dos meus commits, das ${best.h0}h às ${end}h`), 12, acc, { top: n.bottom + 16, left: TEXT_EDGE });
    c.draw(g);
    // The four parts in the day's order, each with a bar as long as its share.
    let y = c.bottom + 40;
    ps.forEach((x) => {
      const on = x === best;
      text(x.name, 12, on ? CREAM : MUTED, { top: y, left: TEXT_EDGE }, "bold").draw(g);
      text(`${x.pct}%`, 12, on ? acc : MUTED, { top: y, right: RIGHT }).draw(g);
      rect(g, TEXT_EDGE, y + 20, MAXW, 4, "#2a2a30");
      rect(g, TEXT_EDGE, y + 20, Math.max(x.pct ? 4 : 0, Math.round((MAXW * x.pct) / 100)), 4, on ? acc : mix(acc, INK, 0.6));
      y += RH;
    });
    foot(g, acc);
  },
};

export const placeCards = (v: View): Card[] => {
  if (!v.week.some((n) => n > 0)) return [];
  const hour = placeOf(v).hour != null && !!v.x?.hours;
  return [deskCard, ...(hour ? [hoursCard, periodsCard] : []), weekCard];
};
