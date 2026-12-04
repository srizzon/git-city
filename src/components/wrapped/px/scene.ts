import { BLEED, BODY, BORDER, CREAM, DIM, H, LIME, PX, RAISED, W, clamp, rnd, setSeed, type G } from "./core";

// The city pieces the stories stage their shots with: a night sky, a skyline, towers whose
// windows light up, neon that flickers on, sparks, and a car. Everything in world units; the
// caller sets the camera with g.translate / g.scale.

export interface Tower {
  x: number;
  w: number;
  h: number;
  floors: number;
  wins: { dx: number; f: number; ph: number; sp: number }[];
}

export function makeTower(x: number, w: number, h: number, seed: number): Tower {
  setSeed(seed);
  const floors = Math.floor((h - 3) / 7);
  const per = Math.max(1, Math.floor((w - 4) / 6));
  const wins: Tower["wins"] = [];
  for (let f = 0; f < floors; f++) for (let k = 0; k < per; k++) wins.push({ dx: 3 + k * 6 + (w - 4 - per * 6) / 2, f, ph: rnd() * 6, sp: 0.3 + rnd() * 1.1 });
  return { x, w, h, floors, wins };
}

/**
 * Draws a tower standing on `ground`. lit: share of floors lit from the bottom (0-1);
 * blink: lit windows come and go on their own; on: the lit colour.
 */
export function drawTower(g: G, o: Tower, ground: number, t: number, { lit = 1, blink = true, on = LIME, body = BODY }: { lit?: number; blink?: boolean; on?: string; body?: string } = {}) {
  const S = PX.S;
  g.fillStyle = body;
  g.fillRect(o.x * S, (ground - o.h) * S, o.w * S, o.h * S);
  for (const w of o.wins) {
    const isLit = (w.f + 0.5) / o.floors < lit && (!blink || Math.sin(t * w.sp + w.ph) > -0.2);
    g.fillStyle = isLit ? on : DIM;
    g.fillRect((o.x + w.dx) * S, (ground - (w.f + 1) * 7 + 2) * S, 3 * S, 3 * S);
  }
}

/** A row of towers across the screen, leaving a gap for the stars of the shot. */
export function skyline(seed: number, gaps: [number, number][], { minH = 50, maxH = 190, from = -20, to = W + 20 } = {}): Tower[] {
  setSeed(seed);
  const out: Tower[] = [];
  let x = from;
  let n = 0;
  while (x < to) {
    const w = 26 + Math.floor(rnd() * 4) * 8;
    const h = minH + Math.floor(rnd() * (maxH - minH));
    const clash = gaps.some(([a, b]) => x < b && x + w > a);
    if (!clash) out.push(makeTower(x, w, h, seed * 31 + n++));
    x += w + 4;
  }
  return out;
}

/** The street the towers stand on, from `ground` to the bottom of the screen. */
export function street(g: G, ground: number, extra = 400) {
  const S = PX.S;
  g.fillStyle = RAISED;
  g.fillRect(-W * S, ground * S, W * 3 * S, (H + BLEED - ground + extra) * S);
  g.fillStyle = BORDER;
  g.fillRect(-W * S, ground * S, W * 3 * S, 3 * S);
}

/** A few still stars in the night sky above `bottom`. */
export function stars(seed: number, bottom: number, n = 26) {
  setSeed(seed);
  const pts = Array.from({ length: n }, () => ({ x: rnd() * W, y: 20 + rnd() * (bottom - 20), ph: rnd() * 6, big: rnd() < 0.2 }));
  return (g: G, t: number) => {
    const S = PX.S;
    for (const p of pts) {
      g.globalAlpha = 0.25 + 0.2 * Math.sin(t * 1.3 + p.ph);
      g.fillStyle = CREAM;
      const s = p.big ? 2 : 1;
      g.fillRect(Math.round(p.x) * S, Math.round(p.y) * S, s * S, s * S);
    }
    g.globalAlpha = 1;
  };
}

/** Neon power-on: off, flashes, then steady. a = seconds since it was switched on. */
export const neon = (a: number) => (a < 0 ? 0 : a < 0.06 ? 1 : a < 0.14 ? 0 : a < 0.2 ? 1 : a < 0.3 ? 0.25 : a < 0.36 ? 1 : a < 0.42 ? 0.4 : 1);

/** Pixel sparks thrown out from points when something switches on; a = seconds since. */
export function sparks(seed: number, from: { x: number; y: number }[], n = 6) {
  setSeed(seed);
  const ps = from.flatMap((o) => Array.from({ length: n }, () => ({ ...o, vx: (rnd() - 0.5) * 120, vy: -40 - rnd() * 90 })));
  return (g: G, a: number, color = LIME) => {
    if (a < 0 || a > 0.7) return;
    const S = PX.S;
    g.fillStyle = color;
    g.globalAlpha = 1 - a / 0.7;
    for (const p of ps) {
      const x = p.x + p.vx * a, y = p.y + p.vy * a + 220 * a * a;
      g.fillRect(Math.round(x) * S, Math.round(y) * S, 2 * S, 2 * S);
    }
    g.globalAlpha = 1;
  };
}

/** Dust puffs at the foot of something that just landed; a = seconds since. */
export function dust(g: G, x: number, w: number, ground: number, a: number) {
  if (a < 0 || a > 0.5) return;
  const S = PX.S;
  g.fillStyle = BORDER;
  g.globalAlpha = 1 - a / 0.5;
  for (let i = 0; i < 6; i++) {
    const d = 4 + a * 50 * (1 + (i % 3) * 0.4);
    g.fillRect(Math.round(x - d - (i % 3) * 3) * S, Math.round(ground - 3 - (i % 2) * 4 - a * 10) * S, 3 * S, 3 * S);
    g.fillRect(Math.round(x + w + d + (i % 3) * 3) * S, Math.round(ground - 3 - (i % 2) * 4 - a * 10) * S, 3 * S, 3 * S);
  }
  g.globalAlpha = 1;
}

/** A small pixel car facing right, wheels on `ground`. Its roof can carry a box. */
export function car(g: G, x: number, ground: number, t: number, { color = LIME, cargo = false }: { color?: string; cargo?: boolean } = {}) {
  const S = PX.S;
  const R = (dx: number, dy: number, w: number, h: number, c: string) => {
    g.fillStyle = c;
    g.fillRect(Math.round(x + dx) * S, Math.round(ground + dy) * S, w * S, h * S);
  };
  const bob = Math.sin(t * 30) > 0 ? 0 : 1;
  R(0, -12 - bob, 34, 7, color); // body
  R(7, -18 - bob, 18, 6, color); // cabin
  R(10, -17 - bob, 5, 4, "#0d0d0f"); // windows
  R(17, -17 - bob, 6, 4, "#0d0d0f");
  R(32, -11 - bob, 2, 2, CREAM); // headlight
  R(4, -5, 7, 5, "#0d0d0f"); // wheels
  R(23, -5, 7, 5, "#0d0d0f");
  R(6, -4, 3, 3, BORDER);
  R(25, -4, 3, 3, BORDER);
  if (cargo) {
    R(9, -27 - bob, 14, 9, CREAM); // the PR box on the roof
    R(9, -23 - bob, 14, 1, BORDER);
  }
}

/** Exhaust puffs behind a moving car (x = the car's left edge). */
export function exhaust(g: G, x: number, ground: number, t: number) {
  const S = PX.S;
  g.fillStyle = BORDER;
  for (let i = 0; i < 3; i++) {
    const p = ((t * 3 + i / 3) % 1);
    g.globalAlpha = 1 - p;
    g.fillRect(Math.round(x - 4 - p * 16) * S, Math.round(ground - 8 - p * 6) * S, 3 * S, 3 * S);
  }
  g.globalAlpha = 1;
}

/**
 * The quiet life behind a story: twinkling stars and small commit squares drifting through
 * the dark. vy = how fast the squares move (units/s, + is down), so a story can make them rush.
 */
export function ambient(seed: number, n = 34) {
  const sky = stars(seed, H, 34);
  setSeed(seed * 7 + 1);
  const bits = Array.from({ length: n }, () => ({ x: rnd() * W, y: rnd() * H, s: rnd() < 0.35 ? 4 : 2, ph: rnd() * 6, lv: rnd() }));
  let last = -1;
  return (g: G, t: number, vy = -8) => {
    const S = PX.S;
    sky(g, t);
    const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, t - last));
    last = t;
    for (const b of bits) {
      b.y += vy * dt * (0.6 + b.lv * 0.8);
      if (b.y < -6) b.y += H + 12;
      if (b.y > H + 6) b.y -= H + 12;
      // Most are dim; now and then one lights up, like a commit landing.
      const glow = Math.max(0, Math.sin(t * 0.7 + b.ph * 3) - 0.8) * 5;
      g.globalAlpha = Math.min(1, 0.35 + 0.3 * b.lv + 0.6 * glow);
      g.fillStyle = glow > 0.2 ? LIME : "#3d4a14";
      g.fillRect(Math.round(b.x) * S, Math.round(b.y) * S, b.s * S, b.s * S);
    }
    g.globalAlpha = 1;
  };
}

export { clamp };
