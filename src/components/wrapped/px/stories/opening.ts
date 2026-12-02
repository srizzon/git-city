import {
  BORDER, CREAM, DIM, GROUND, H, LIME, LV, MARGIN, MUTED, PX, W,
  clamp, cutTo, fit, imageEl, outCubic, outQuart, place, rgb, rnd, setSeed, sq, textEl, wpx,
  type El, type G, type Px, tr,
} from "../core";
import type { StoryDef } from "../story";
import type { View } from "../view";
import { faceSrc } from "./helpers-a";

// Opening, layout L2 (approved): the year's contribution graph appears one square a day, then
// every square flies to a pixel of the screen (year, Wrapped, photo, name), centred in the sky;
// the month city rises on the horizon and "Tap to start" blinks on the street.

interface Item {
  el: El;
  at: number;
  fade?: boolean;
  extra: Px[];
  done: number;
}
interface Day {
  x: number;
  y: number;
  lv: number;
  c: number[];
  in: number;
  to?: Px;
  tc?: number[];
  go?: number;
  item?: Item;
}

function screen(v: View, img: CanvasImageSource) {
  const full = W - 2 * MARGIN;
  const HEAD = 150;
  // The header joins the lockup, right above the year; the whole group sits centred in the sky.
  const name = cutTo("@" + v.login, 12, full - 38);
  const nm = textEl(name, 12, 0, MUTED);
  const x0 = (W - (28 + 10 + wpx(nm))) / 2;
  const face = imageEl(img, x0, HEAD, 28);
  const who = place(nm, { left: x0 + 38, cy: HEAD + 14 });
  const at = (el: El, t: number, fade = false): Item => ({ el, at: t, fade, extra: [], done: 0 });
  const yr = place(fit(String(v.year), full, LIME), { cx: W / 2, top: HEAD + 28 + 22 });
  const wr = place(textEl("Wrapped", 40, 0, CREAM), { cx: W / 2, top: yr.bottom + 20 });
  const ln = place(textEl(tr("Your year in code", "Seu ano em código"), 16, 0, MUTED, { spacing: 1 }), { cx: W / 2, top: wr.bottom + 22 });
  return [at(yr, 0), at(wr, 0.22), at(ln, 0.4, true), at(face, 0.3), at(who, 0.36)];
}

// The year builds the screen.
function build(v: View, img: CanvasImageSource) {
  const S = PX.S;
  setSeed(11);
  const items = screen(v, img);
  const line = items.splice(items.findIndex((i) => i.fade), 1)[0]; // the small line just fades in
  const cell = 5, gap = 1, cols = Math.ceil(v.levels.length / 7);
  const gx = (W - cols * (cell + gap)) / 2, gy = 290;
  const days: Day[] = v.levels.map((lv, i) => {
    const col = Math.floor(i / 7), row = i % 7, l = Math.max(0, Math.min(4, lv));
    return { x: (gx + col * (cell + gap)) * S, y: (gy + row * (cell + gap)) * S, lv: l, c: rgb(LV[l]), in: 0.05 + col * 0.008 };
  });
  // Hand out the days: each element, in order, takes the days nearest under its pixels (left to right).
  const FLY = 0.75, GO = 0.7, STEP = 0.09;
  let pool = days.slice();
  items.forEach((it, n) => {
    const px = it.el.px.slice().sort((a, b) => a.x - b.x);
    const take = pool.length >= px.length ? px.length : pool.length;
    const chosen = pool
      .slice()
      .sort((a, b) => a.x - b.x)
      .filter((_, i, arr) => i % Math.max(1, Math.floor(arr.length / take)) === 0)
      .slice(0, take);
    const used = new Set(chosen);
    pool = pool.filter((d) => !used.has(d));
    chosen.forEach((d, i) => {
      const p = px[i];
      d.to = p;
      d.tc = rgb(p.color);
      d.go = GO + n * STEP + rnd() * 0.12;
      d.item = it;
    });
    it.extra = px.slice(chosen.length); // more pixels than days left: these fade in
    it.done = GO + n * STEP + 0.12 + FLY;
  });
  const lineAt = GO + items.length * STEP + FLY * 0.6;
  const end = Math.max(...items.map((i) => i.done), lineAt + 0.3);
  const draw = (g: G, t: number) => {
    for (const it of items) if (t >= it.done) it.el.real(g);
    if (t >= lineAt) {
      g.globalAlpha = clamp((t - lineAt) / 0.3);
      line.el.real(g);
      g.globalAlpha = 1;
    }
    for (const d of days) {
      if (t < d.in) continue;
      const a = clamp((t - d.in) / 0.12);
      if (!d.to || !d.item || !d.tc || d.go === undefined) {
        // days not needed: dim and sink away
        const k = clamp((t - GO) / 0.5);
        if (k >= 1) continue;
        sq(g, d.x, d.y + outCubic(k) * 30 * S, cell * S - 1, LV[d.lv], a * (1 - k));
        continue;
      }
      if (t >= d.item.done) continue;
      const k = outQuart(clamp((t - d.go) / FLY));
      const x = d.x + (d.to.x - d.x) * k, y = d.y + (d.to.y - d.y) * k;
      const sz = cell * S + (d.to.s - cell * S) * k;
      const tc = d.tc;
      const c = d.c.map((val, j) => Math.round(val + (tc[j] - val) * k));
      sq(g, x, y, Math.max(1, sz - (sz >= 6 ? 1 : 0)), `rgb(${c[0]},${c[1]},${c[2]})`, a);
    }
    for (const it of items)
      for (const p of it.extra) {
        const k = clamp((t - (it.done - 0.25)) / 0.25);
        if (k > 0 && t < it.done) sq(g, p.x, p.y, p.s - 1, p.color, k);
      }
  };
  return { end, draw };
}

// The city on the horizon: twelve buildings (one per month, real heights) on the ground line;
// their windows come and go.
function horizon(months: number[]) {
  setSeed(5);
  const n = 12, gap = 4, bw = (W - 24 - gap * (n - 1)) / n, max = Math.max(1, ...months), U = 7;
  const blds = months.map((m, i) => {
    const floors = Math.max(2, Math.round((m / max) * 16));
    const x = 12 + i * (bw + gap);
    const wins: { x: number; y: number; ph: number; sp: number }[] = [];
    const per = Math.floor((bw - 4) / 6);
    for (let f = 0; f < floors; f++)
      for (let k = 0; k < per; k++) wins.push({ x: x + 3 + k * 6 + (bw - 4 - per * 6) / 2, y: GROUND - (f + 1) * U + 2, ph: rnd() * 6, sp: 0.3 + rnd() * 1.1 });
    return { x, h: floors * U + 3, wins, at: 1.0 + i * 0.05 };
  });
  return (g: G, t: number) => {
    const S = PX.S;
    const road = outCubic(clamp((t - 0.7) / 0.4));
    g.fillStyle = "#161618";
    g.fillRect(0, GROUND * S, W * S * road, (H - GROUND) * S);
    g.fillStyle = BORDER;
    g.fillRect(0, GROUND * S, W * S * road, 3 * S);
    for (const b of blds) {
      const k = outCubic(clamp((t - b.at) / 0.45));
      if (k <= 0) continue;
      const h = b.h * k;
      g.fillStyle = "#1c1c20";
      g.fillRect(b.x * S, (GROUND - h) * S, bw * S, h * S);
      for (const w of b.wins) {
        if (w.y < GROUND - h) continue;
        g.fillStyle = Math.sin(t * w.sp + w.ph) > -0.1 ? LIME : DIM;
        g.fillRect(w.x * S, w.y * S, 3 * S, 3 * S);
      }
    }
  };
}

export const opening: StoryDef = {
  id: "opening",
  make(ctx) {
    const base = build(ctx.v, faceSrc(ctx.img));
    const city = horizon(ctx.v.months);
    // "Tap to start", centred on the street, blinking once the screen is built.
    const tap = document.createElement("p");
    tap.textContent = tr("Tap to start", "Toque para começar");
    Object.assign(tap.style, {
      position: "absolute", left: "0", right: "0", bottom: "17px", margin: "0", textAlign: "center",
      fontSize: "11px", letterSpacing: ".2em", color: CREAM, opacity: "0", zIndex: "2", pointerEvents: "none",
    });
    ctx.host.appendChild(tap);
    const showAt = base.end + 0.25;
    return {
      draw(g, t) {
        base.draw(g, t);
        city(g, t);
        tap.style.opacity = t <= showAt ? "0" : (t - showAt) % 1.2 < 0.6 ? "1" : "0.3";
      },
      dispose() {
        tap.remove();
      },
    };
  },
};
