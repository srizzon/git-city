import { TOP, BG, BORDER, CREAM, LIME, LV, MUTED, PX, TEXT_EDGE, W, WD_SHORT, clamp, easeIO, fadeText, label, outBack, outCubic, place, rnd, setSeed, textEl, tr, type El, type G } from "../core";
import type { StoryDef } from "../story";
import type { View } from "../view";
import { fitLines } from "./helpers-c";
import { bed, ticks } from "../sound";

// #15 hook ("We booked you a desk at your coding place.") and #16 the place itself, built from the peak
// commit hour and the busiest weekday (replaces the old hours story). Approved 2026-12-03 as Clock: a big
// wall clock spins through the day in the hook, lands on the dev's hour and shrinks onto the room's wall.

const MAXW = W - 2 * TEXT_EDGE;
type Kind = "night" | "dawn" | "office" | "evening" | "garage";
export interface Place {
  kind: Kind;
  hour: number | null;
  day: number; // Mon = 0
  title: string;
  fact: string;
  verdict: string;
}

const hourEn = (h: number) => (h === 0 ? "midnight" : h < 12 ? `${h} AM` : h === 12 ? "noon" : `${h - 12} PM`);
const atHour = (h: number) => tr(`at ${hourEn(h)}`, h === 0 ? "à meia-noite" : h === 1 ? "à 1h" : `às ${h}h`);
const ticketHour = (h: number) => tr(h === 0 ? "12 AM" : h < 12 ? `${h} AM` : h === 12 ? "12 PM" : `${h - 12} PM`, `${h}h`);
const EN_PL = ["Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays", "Sundays"];
const PT_PL = ["segundas", "terças", "quartas", "quintas", "sextas", "sábados", "domingos"];
const onDays = (d: number) => tr(`on ${EN_PL[d]}`, `${d >= 5 ? "nos" : "nas"} ${PT_PL[d]}`);

export function placeOf(v: View): Place {
  const hs = v.x?.hours ?? null;
  const hour = hs ? hs.indexOf(Math.max(...hs)) : null;
  const week = v.week;
  const sum = week.reduce((a, b) => a + b, 0) || 1;
  const day = week.indexOf(Math.max(...week));
  const weekend = (week[5] + week[6]) / sum;
  const kind: Kind = weekend >= 0.4 || day >= 5 ? "garage" : hour == null ? "office" : hour < 5 || hour >= 22 ? "night" : hour < 9 ? "dawn" : hour < 18 ? "office" : "evening";
  const sunday = week[6] >= week[5];
  const title = {
    night: tr("A dark room, one monitor on", "Um quarto escuro, só o monitor aceso"),
    dawn: tr("A desk before sunrise", "Uma mesa antes do sol nascer"),
    office: tr("An office desk by the window", "Uma mesa de escritório na janela"),
    evening: tr("A home office after dinner", "Um home office depois da janta"),
    garage: sunday ? tr("A garage on a Sunday", "Uma garagem num domingo") : tr("A garage on a Saturday", "Uma garagem num sábado"),
  }[kind];
  const verdict = {
    night: tr("On call before anyone calls.", "O on-call nem precisa te chamar."),
    dawn: tr("Pushed before the coffee's done.", "Push antes do café passar."),
    office: tr("Business hours. Practically a myth.", "Horário comercial. Quase um mito."),
    evening: tr("Dinner, then merge.", "Depois da janta, o merge."),
    garage: sunday ? tr("A Sunday with no deploy? Not you.", "Domingo sem deploy? Você não.") : tr("A Saturday with no deploy? Not you.", "Sábado sem deploy? Você não."),
  }[kind];
  const fact = hour == null ? tr(`You pushed the most ${onDays(day)}.`, `Você mais commitou ${onDays(day)}.`) : tr(`You pushed the most ${atHour(hour)}, ${onDays(day)}.`, `Você mais commitou ${atHour(hour)}, ${onDays(day)}.`);
  return { kind, hour, day, title, fact, verdict };
}

// ─── Pixel helpers ───────────────────────────────────────────

const rect = (g: G, x: number, y: number, w: number, h: number, c: string, a = 1) => {
  if (w <= 0 || h <= 0 || a <= 0) return;
  const S = PX.S;
  g.globalAlpha = a;
  g.fillStyle = c;
  g.fillRect(Math.round(x * S), Math.round(y * S), Math.round(w * S), Math.round(h * S));
  g.globalAlpha = 1;
};
const disc = (g: G, cx: number, cy: number, r: number, c: string, a = 1) => {
  for (let dy = -r; dy <= r; dy += 2) {
    const half = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy)) / 2) * 2;
    rect(g, cx - half, cy + dy - 1, half * 2, 2, c, a);
  }
};
const hand = (g: G, cx: number, cy: number, ang: number, len: number, c: string, w = 2, a = 1) => {
  for (let i = 0; i <= len; i += 1) rect(g, Math.round(cx + Math.sin(ang) * i) - w / 2, Math.round(cy - Math.cos(ang) * i) - w / 2, w, w, c, a);
};
/** A pool of light in pixel bands: concentric discs, each a little brighter towards the source. */
const pool = (g: G, cx: number, cy: number, r: number, c: string, a: number) => {
  for (let k = 0; k < 8; k++) disc(g, cx, cy, Math.round((r * (8 - k)) / 8 / 2) * 2, c, a);
};
const fade = (g: G, el: El, a: number) => {
  if (a <= 0) return;
  g.globalAlpha = Math.min(1, a);
  el.real(g);
  g.globalAlpha = 1;
};

export function sky(h: number | null): { bands: string[]; lit: number; stars: boolean; sun: string | null; moon: boolean } {
  const x = h ?? 14;
  if (x < 5 || x >= 22) return { bands: ["#07081a", "#0b0d22", "#10132c"], lit: 0.8, stars: true, sun: null, moon: true };
  if (x < 8) return { bands: ["#2b2440", "#6b3a4a", "#c8743a"], lit: 0.4, stars: false, sun: "#f2b25c", moon: false };
  if (x < 17) return { bands: ["#3a5a7a", "#4d6f8e", "#6688a4"], lit: 0, stars: false, sun: "#f2e2a8", moon: false };
  if (x < 19) return { bands: ["#3a2a50", "#8a4458", "#d0703c"], lit: 0.3, stars: false, sun: "#f2a24c", moon: false };
  return { bands: ["#0e1230", "#1a1c40", "#2a2450"], lit: 0.7, stars: true, sun: null, moon: false };
}
const DIM: Record<Kind, number> = { night: 0.62, dawn: 0.3, office: 0, evening: 0.42, garage: 0.35 };

// ─── The room ───────────────────────────────────────────────

export const RX = 40, RW = 280, RH = 196;
export interface Room {
  ry: number;
  clock: { x: number; y: number; r: number };
  cal: El;
  draw: (g: G, t: number, o?: { on?: number[]; clock?: { x: number; y: number; r: number; ang: number; a?: number }; alpha?: number }) => void;
}

/** The place as a room: window (sky by hour) or garage door, wall clock on the peak hour, calendar on the
 * busiest weekday, desk, monitor, chair, mug. `on` (0..1 each) lights it piece by piece:
 * [walls, window, lamp, monitor, props]. */
export function makeRoom(p: Place, ry: number): Room {
  const sk = sky(p.hour);
  const dim = DIM[p.kind];
  const floorY = ry + 150;
  const wx = RX + 12, wy = ry + 18, ww = 80, wh = 78;
  setSeed(7 + p.day * 31 + (p.hour ?? 0));
  const towers = Array.from({ length: 6 }, (_, i) => ({ x: wx + 3 + i * 13, w: 11 + Math.round(rnd() * 4), h: 16 + Math.round(rnd() * 28), wins: Array.from({ length: 12 }, () => rnd()) }));
  const stars = Array.from({ length: 12 }, () => ({ x: wx + 4 + Math.round(rnd() * (ww - 8)), y: wy + 4 + Math.round(rnd() * 26) }));
  const code = Array.from({ length: 5 }, () => ({ w: 12 + Math.round(rnd() * 36), ind: Math.round(rnd() * 3) * 6, c: rnd() > 0.6 ? LIME : LV[2] }));
  const leds = Array.from({ length: 12 }, () => ({ ph: rnd() * 6, sp: 1 + rnd() * 3 }));
  const clock = { x: RX + 208, y: ry + 28, r: 16 };
  // Calendar on the wall, between the window and the clock.
  const kx = RX + 144, ky = ry + 8, kw = 38, kh = 34;
  const cal = place(textEl(WD_SHORT[p.day].toUpperCase(), 12, 0, BG, { font: "bold" }), { cx: kx + kw / 2, cy: ky + 22 });
  // Desk, monitor, the dev seen from behind in a chair, and the server rack in the corner.
  const deskY = ry + 110, dx = RX + 60, dw = 160;
  const sw = 64, sh = 40, sx = dx + dw / 2 - sw / 2, sy = ry + 50; // screen, centred over the desk
  const px = dx + dw / 2; // the dev sits centred, head in front of the screen
  const rk = { x: RX + 242, y: ry + 44, w: 32, h: floorY - (ry + 44) };

  const drawClock = (g: G, c: { x: number; y: number; r: number; ang: number }, a: number) => {
    disc(g, c.x, c.y, c.r + 3, BORDER, a);
    disc(g, c.x, c.y, c.r, "#d9cfbc", a);
    for (let i = 0; i < 12; i++) {
      const an = (i / 12) * Math.PI * 2, s = c.r / 20;
      rect(g, c.x + Math.sin(an) * (c.r - 4 * s) - 1, c.y - Math.cos(an) * (c.r - 4 * s) - 1, 2, 2, "#4a443a", a);
    }
    hand(g, c.x, c.y, 0, c.r * 0.75, "#4a443a", Math.max(2, Math.round(c.r / 14)), a);
    hand(g, c.x, c.y, c.ang, c.r * 0.5, BG, Math.max(2, Math.round(c.r / 10)), a);
    rect(g, c.x - 2, c.y - 2, 4, 4, BG, a);
  };

  return {
    ry,
    clock,
    cal,
    draw(g, t, o = {}) {
      const on = o.on ?? [1, 1, 1, 1, 1];
      const A = o.alpha ?? 1;
      const wall = on[0] * A, wa = on[1] * A, led = on[2] * A, m = on[3] * A, props = on[4] * A;
      // Walls, skirting, floor.
      rect(g, RX, ry, RW, RH, "#131317", wall);
      rect(g, RX, floorY, RW, RH - (floorY - ry), "#18181d", wall);
      for (let x = RX; x < RX + RW; x += 24) rect(g, x, floorY + 2, 1, RH - (floorY - ry) - 2, "#141418", wall);
      rect(g, RX, floorY - 3, RW, 3, "#1f1f25", wall);
      // Back: a window on the city, or the garage door.
      if (p.kind === "garage") {
        const gw = 120;
        rect(g, wx - 4, ry + 10, gw + 8, floorY - ry - 10, BORDER, wa);
        for (let y = ry + 14; y < floorY - 2; y += 7) rect(g, wx, y, gw, 5, (y - ry) % 14 < 7 ? "#202027" : "#1a1a20", wa);
        rect(g, wx + gw / 2 - 12, floorY - 12, 24, 3, "#3a3a44", wa);
      } else {
        rect(g, wx - 4, wy - 4, ww + 8, wh + 8, BORDER, wa);
        sk.bands.forEach((c, i) => rect(g, wx, wy + (i * wh) / 3, ww, wh / 3 + 1, c, wa));
        if (sk.stars) stars.forEach((s, i) => rect(g, s.x, s.y, 2, 2, CREAM, wa * (0.4 + 0.6 * Math.abs(Math.sin(t * 1.3 + i)))));
        if (sk.moon) {
          disc(g, wx + ww - 22, wy + 16, 8, "#e8e2c8", wa);
          disc(g, wx + ww - 18, wy + 13, 7, sk.bands[0], wa);
        }
        if (sk.sun) disc(g, wx + 24, wy + wh - 28, 8, sk.sun, wa);
        towers.forEach((tw) => {
          rect(g, tw.x, wy + wh - tw.h, tw.w, tw.h, "#0c0c10", wa);
          tw.wins.forEach((r, i) => {
            const y = wy + wh - tw.h + 4 + Math.floor(i / 2) * 6;
            if (y > wy + wh - 4) return;
            if (r < sk.lit) rect(g, tw.x + 3 + (i % 2) * 5, y, 2, 2, r < sk.lit * 0.3 ? LIME : LV[3], wa);
          });
        });
        rect(g, wx + ww / 2 - 1, wy, 3, wh, BORDER, wa);
        rect(g, wx, wy + wh / 2 - 1, ww, 3, BORDER, wa);
        rect(g, wx - 6, wy + wh + 4, ww + 12, 3, "#26262c", wa); // sill
        if (p.kind === "office") {
          // A plant under the window.
          rect(g, RX + 22, floorY - 18, 16, 18, "#4a3a2c", wall);
          rect(g, RX + 20, floorY - 20, 20, 3, "#5a4634", wall);
          [[-8, -14, 7, 12], [6, -18, 7, 14], [-2, -28, 6, 16], [-12, -26, 6, 10], [10, -30, 5, 10]].forEach(([x, y, w, h]) => rect(g, RX + 29 + x, floorY - 20 + y, w, h, LV[2], wall));
        }
      }
      // Clock (on the peak hour) and calendar (the busiest weekday).
      if (!o.clock && p.hour != null) drawClock(g, { ...clock, ang: ((p.hour % 12) / 12) * Math.PI * 2 }, props);
      rect(g, kx, ky, kw, kh, "#d9cfbc", props);
      rect(g, kx, ky, kw, 9, LIME, props);
      rect(g, kx + 8, ky - 3, 2, 6, "#4a443a", props);
      rect(g, kx + kw - 10, ky - 3, 2, 6, "#4a443a", props);
      fade(g, cal, props);
      // Server rack in the corner (the hook's joke).
      rect(g, rk.x, rk.y, rk.w, rk.h, BORDER, wall);
      rect(g, rk.x + 2, rk.y + 2, rk.w - 4, rk.h - 2, "#17171c", wall);
      for (let i = 0; i < 6; i++) {
        const y = rk.y + 6 + i * 16;
        rect(g, rk.x + 5, y, rk.w - 10, 12, "#202028", wall);
        rect(g, rk.x + 8, y + 5, 12, 2, "#2c2c36", wall);
      }
      // Desk.
      rect(g, dx, deskY, dw, 5, "#3a322a", wall);
      rect(g, dx, deskY + 5, dw, 2, "#2a241e", wall);
      rect(g, dx + 6, deskY + 7, 4, floorY - deskY - 7, "#2a241e", wall);
      rect(g, dx + dw - 10, deskY + 7, 4, floorY - deskY - 7, "#2a241e", wall);
      // Monitor on its stand, keyboard and mouse.
      rect(g, sx - 4, sy - 4, sw + 8, sh + 8, "#26262e", wall);
      rect(g, sx, sy, sw, sh, "#0a0f06", wall);
      rect(g, sx + sw / 2 - 3, sy + sh + 4, 6, deskY - (sy + sh + 4), "#26262e", wall);
      rect(g, sx + sw / 2 - 12, deskY - 2, 24, 2, "#26262e", wall);
      // A coffee mug: cup, coffee line, handle.
      const mx = dx + dw - 22, my = deskY - 10;
      rect(g, mx, my, 9, 10, "#c9c0ae", props);
      rect(g, mx + 1, my + 1, 7, 2, "#4a2e1c", props);
      rect(g, mx + 9, my + 2, 3, 2, "#c9c0ae", props);
      rect(g, mx + 11, my + 2, 2, 6, "#c9c0ae", props);
      rect(g, mx + 9, my + 6, 3, 2, "#c9c0ae", props);
      for (let i = 0; i < 3; i++) {
        const k = (t * 0.7 + i / 3) % 1;
        rect(g, mx + 2 + i * 2 + Math.sin(k * 6 + i * 2) * 2, my - 3 - k * 14, 2, 2, CREAM, props * (1 - k) * 0.5);
      }
      // The room's own light, then soft stepped pools of light from each source.
      rect(g, RX, ry, RW, RH, "#000", dim * wall);
      g.save();
      g.beginPath();
      g.rect(RX * PX.S, ry * PX.S, RW * PX.S, RH * PX.S);
      g.clip();
      if (dim > 0.2 && m > 0) pool(g, sx + sw / 2, sy + sh / 2, 84, LIME, 0.016 * m * (dim / 0.62));
      if (p.kind === "garage" && led > 0) pool(g, RX + 71, ry + 34, 72, "#f2e2a8", 0.02 * led);
      g.restore();
      // Light sources stay bright: the screen (and its glow on the dev), rack LEDs, the garage bulb.
      if (m > 0) {
        code.forEach((c, i) => rect(g, sx + 6 + c.ind, sy + 6 + i * 6, Math.min(c.w, sw - 12 - c.ind), 2, c.c, m));
        if (Math.floor(t * 2) % 2) rect(g, sx + 6, sy + 6 + 5 * 6, 4, 2, LIME, m);
      }
      // The dev, from behind: hood, shoulders, the chair in front.
      // Backlit at night: a dark silhouette in front of the bright screen.
      const sil = dim > 0.2;
      const hood = sil ? "#0e0e12" : "#2c2c38", shirt = sil ? "#0c0c10" : "#262630", seat = sil ? "#0a0a0d" : "#1c1c22", seatTop = sil ? "#16161b" : "#2e2e38";
      disc(g, px, ry + 80, 11, hood, wall);
      rect(g, px - 13, ry + 90, 26, 4, hood, wall);
      rect(g, px - 19, ry + 94, 38, 20, shirt, wall);
      rect(g, px - 22, ry + 106, 44, 30, seat, wall);
      rect(g, px - 22, ry + 106, 44, 2, seatTop, wall);
      rect(g, px - 3, ry + 136, 6, floorY - ry - 140, seat, wall);
      rect(g, px - 18, floorY - 4, 36, 3, seat, wall);
      rect(g, px - 20, floorY - 2, 4, 2, seatTop, wall);
      rect(g, px + 16, floorY - 2, 4, 2, seatTop, wall);
      // Rim light: the screen catches the edges of the hood and shoulders.
      if (m > 0 && dim > 0.2) {
        {
          const a = 0.55 * m;
          rect(g, px - 11, ry + 74, 2, 10, LIME, a);
          rect(g, px + 9, ry + 74, 2, 10, LIME, a);
          rect(g, px - 7, ry + 69, 14, 2, LIME, a);
          rect(g, px - 19, ry + 94, 2, 8, LIME, a * 0.7);
          rect(g, px + 17, ry + 94, 2, 8, LIME, a * 0.7);
        }
      }
      if (led > 0) leds.forEach((l, i) => {
        const y = rk.y + 11 + Math.floor(i / 2) * 16;
        const onx = Math.sin(t * l.sp + l.ph) > -0.2;
        rect(g, rk.x + rk.w - 12 + (i % 2) * 4, y, 2, 2, i % 5 === 3 ? "#e0704a" : LIME, led * (onx ? 1 : 0.2));
      });
      if (p.kind === "garage") {
        const bx = RX + 70;
        rect(g, bx, ry, 2, 30, "#3a3a44", wall);
        disc(g, bx + 1, ry + 34, 4, led > 0 ? "#f2e2a8" : "#3a3a44", wall);
      }
      if (o.clock) drawClock(g, o.clock, o.clock.a ?? 1);
      rect(g, RX - 2, ry - 2, RW + 4, 2, BORDER, wall);
      rect(g, RX - 2, ry + RH, RW + 4, 2, BORDER, wall);
      rect(g, RX - 2, ry, 2, RH, BORDER, wall);
      rect(g, RX + RW, ry, 2, RH, BORDER, wall);
    },
  };
}

// ─── Shared text ─────────────────────────────────────────────

const RY = 216;
function hookText() {
  const h = fitLines(tr("We booked you a desk at your coding place.", "Reservamos uma mesa no seu lugar de codar."), MAXW, [[24, 3], [20, 3]], "bold");
  const top = TOP;
  const lines = h.lines.map((l, i) => label(l, h.size, LIME, { top: top + i * (h.size + 8), font: "bold" }));
  const sub = label(tr("By the server rack, sorry.", "Do lado do rack, foi mal."), 12, CREAM, { top: top + h.lines.length * (h.size + 8) + 6 });
  return { lines, sub, bottom: top + h.lines.length * (h.size + 8) + 18 };
}
function placeText(p: Place) {
  const head = label(tr("Your coding place", "Seu lugar de codar"), 12, MUTED, { top: 96 });
  const ti = fitLines(p.title, MAXW, [[20, 2], [16, 2]], "bold");
  const titles = ti.lines.map((l, i) => label(l, ti.size, LIME, { top: 120 + i * (ti.size + 8) + (ti.lines.length === 1 ? 12 : 0), font: "bold" }));
  const fa = fitLines(p.fact, MAXW, [[12, 2], [8, 3]]);
  const facts = fa.lines.map((l, i) => label(l, fa.size, CREAM, { top: RY + RH + 22 + i * (fa.size + 8) }));
  const verdict = label(p.verdict, 12, LIME, { top: RY + RH + 22 + fa.lines.length * (fa.size + 8) + 6 });
  return { head, titles, facts, verdict };
}
// When each line of the place's text fades in, after `at`.
const TITLE_D = 0.1, FACT_D = 0.5, VERDICT_D = 0.9;
const textIn = (g: G, t: number, x: ReturnType<typeof placeText>, at: number) => {
  fadeText(g, x.head, t, at);
  x.titles.forEach((e, i) => fadeText(g, e, t, at + TITLE_D + i * 0.12));
  x.facts.forEach((e, i) => fadeText(g, e, t, at + FACT_D + i * 0.1));
  fadeText(g, x.verdict, t, at + VERDICT_D);
};
const hookOut = (g: G, t: number, h: ReturnType<typeof hookText>, at: number) => {
  const a = 1 - clamp((t - at) / 0.25);
  h.lines.forEach((e) => fade(g, e, a));
  fade(g, h.sub, a);
};
const HOOK0 = 0.15, HOOK_SUB = 0.9;
const hookIn = (g: G, t: number, h: ReturnType<typeof hookText>) => {
  h.lines.forEach((e, i) => fadeText(g, e, t, HOOK0 + i * 0.15));
  fadeText(g, h.sub, t, HOOK_SUB);
};
const has = (v: View) => v.week.some((n) => n > 0);

// ─── A big wall clock spins through the day; it stops on your hour and the room opens around it. ──

const BIG = { x: W / 2, y: RY + 100, r: 60 };
// The hook's clock grows in at CLOCK_IN, its hands turning SPIN radians a second.
const CLOCK_IN = 0.5, CLOCK_D = 0.5, SPIN = 7, HOOK_END = 2.2;
/** Which hour mark the hand has passed at angle `ang`: a clock tick each time it changes. */
const hourMark = (ang: number) => Math.floor(ang / (Math.PI / 6));
export const placeHook: StoryDef = {
  id: "place-hook",
  when: has,
  make({ v }) {
    const p = placeOf(v);
    const h = hookText();
    const room = makeRoom(p, RY);
    return {
      end: HOOK_END,
      // A tease under the question, its two lines, then the clock ticking past each hour as it spins.
      cues: ticks(CLOCK_IN, HOOK_END, (t) => hourMark(t * SPIN), 0.7, { climb: false, sfx: "clocktick" }),
      draw(g, t) {
        hookIn(g, t, h);
        const a = outBack(clamp((t - CLOCK_IN) / CLOCK_D));
        const r = BIG.r * a;
        if (r > 2) room.draw(g, t, { on: [0, 0, 0, 0, 0], clock: { x: BIG.x, y: BIG.y, r, ang: t * SPIN } });
      },
    };
  },
};
/** Each room's sound, low under the music. */
const AMB = { garage: "amb-garage", office: "amb-office", night: "amb-night", dawn: "amb-dawn", evening: "amb-evening" } as const;
export const codingPlace: StoryDef = {
  id: "place",
  when: has,
  continues: true,
  make({ v }) {
    const p = placeOf(v);
    const h = hookText();
    const room = makeRoom(p, RY);
    const x = placeText(p);
    // Hands keep spinning from the hook (ang = t * 7 at the hook's end + 1.4s), then ease onto the hour.
    const target = (((p.hour ?? 9) % 12) / 12) * Math.PI * 2;
    const a0 = 3.6 * SPIN;
    const turns = Math.ceil((a0 + SPIN * 0.6 - target) / (Math.PI * 2)) + 1;
    const goal = target + turns * Math.PI * 2;
    // The hands stop on the hour at STOP; the clock shrinks onto the wall from ZOOM0; the words at TEXT_AT.
    const STOP = 1.1, ZOOM0 = 1.2, ZOOM_D = 0.7, TEXT_AT = 1.6;
    const angAt = (t: number) => (p.hour == null ? a0 + t * SPIN : a0 + (goal - a0) * outCubic(clamp(t / STOP)));
    const known = p.hour != null;
    return {
      end: 3.3,
      // The clock ticks slower and slower until the hands stop on your hour with a bell, then the room's
      // own sound as the camera pulls back into it. With no hour the clock never stops: no bell.
      cues: [
        ...ticks(0, known ? STOP : ZOOM0 + ZOOM_D, (t) => hourMark(angAt(t)), 0.7, { climb: false, sfx: "clocktick" }),
        ...(known ? [{ at: STOP, sfx: "clockbell" as const, gain: 0.7 }] : []),
        bed(ZOOM0, AMB[p.kind], 4, 0.7),
      ],
      draw(g, t) {
        hookOut(g, t, h, 0);
        const ang = angAt(t);
        const z = easeIO(clamp((t - ZOOM0) / ZOOM_D));
        const c = room.clock;
        const cl = { x: BIG.x + (c.x - BIG.x) * z, y: BIG.y + (c.y - BIG.y) * z, r: BIG.r + (c.r - BIG.r) * z, ang };
        // A stop "tick": the clock jolts once when the hands land.
        const jolt = t > STOP && t < 1.2 ? 2 : 0;
        // No hour known: the clock never lands, it fades while the room opens.
        room.draw(g, t, { on: [z, z, z, z, z], clock: { ...cl, r: cl.r + jolt, a: p.hour == null ? 1 - z : 1 } });
        if (p.hour != null && t > STOP && t < 1.9) {
          const el = place(textEl(ticketHour(p.hour), 16, 0, CREAM, { font: "bold" }), { cx: W / 2, top: BIG.y + BIG.r + 18 });
          fade(g, el, 1 - clamp((t - 1.3) / 0.4));
        }
        textIn(g, t, x, TEXT_AT);
      },
    };
  },
};

