// Git City Wrapped's pixel engine: everything is drawn on a 360x640 canvas in
// Silkscreen, snapped to the font's 8-px grid, at PX.S device pixels per unit.
// Text is turned into its pixels so stories can animate them one by one.

export const W = 360;
export const H = 640;
/** How far a full-bleed background runs past the 640 stage, for phones taller than 9:16. */
export const BLEED = 400;
export const MARGIN = 28;
/** Instagram Stories covers ~83 units on top and ~113 at the bottom of 640. */
export const SAFE_T = 83;
export const SAFE_B = 527;

export const BG = "#0d0d0f";
export const CREAM = "#e8dcc8";
export const LIME = "#c8e64a";
export const MUTED = "#8c8c9c";
export const BORDER = "#2a2a30";
export const DIM = "#2a2a30";
export const RAISED = "#161618";
export const BODY = "#1c1c20";
export const LV = ["#1e1e24", "#3d4a14", "#6b8418", "#a3c22e", "#c8e64a"];

// ─── Language ─────────────────────────────────────────────────
// The Wrapped speaks the viewer's language (English or Portuguese). setLang swaps the
// name lists in place, so every story and card reads the current ones; tr(en, pt) picks a line.

export type WLang = "en" | "pt";
export const LANG = { cur: "en" as WLang };
export const tr = (en: string, pt: string) => (LANG.cur === "pt" ? pt : en);

const NAMES = {
  en: {
    monthShort: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    month: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    wdShort: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    wdPlural: ["Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays", "Sundays"],
    wdOne: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
  },
  pt: {
    monthShort: ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"],
    month: ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"],
    wdShort: ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"],
    wdPlural: ["Segundas", "Terças", "Quartas", "Quintas", "Sextas", "Sábados", "Domingos"],
    wdOne: ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"],
  },
};
export const MONTH_SHORT = [...NAMES.en.monthShort];
export const MONTH_NAMES = [...NAMES.en.month];
export const WD_SHORT = [...NAMES.en.wdShort];
export const WD_PLURAL = [...NAMES.en.wdPlural];
export const WD_ONE = [...NAMES.en.wdOne];

/** "beat X by n" / "tied with X" for the weekday duel, with Portuguese articles (as sextas, os sábados). */
export function duelLine(loser: number, by: number) {
  const pt = `${loser >= 5 ? "os" : "as"} ${NAMES.pt.wdPlural[loser].toLowerCase()}`;
  return by === 0 ? tr(`tied with ${NAMES.en.wdPlural[loser]}`, `empataram com ${pt}`) : tr(`beat ${NAMES.en.wdPlural[loser]} by ${fmt(by)}`, `venceram ${pt} por ${fmt(by)}`);
}

export function setLang(l: WLang) {
  LANG.cur = l;
  const n = NAMES[l];
  MONTH_SHORT.splice(0, 12, ...n.monthShort);
  MONTH_NAMES.splice(0, 12, ...n.month);
  WD_SHORT.splice(0, 7, ...n.wdShort);
  WD_PLURAL.splice(0, 7, ...n.wdPlural);
  WD_ONE.splice(0, 7, ...n.wdOne);
}
export const FONT = "Silkscreen";
/** The type roles, all Silkscreen: hierarchy comes from weight, size and colour. [weight, family]. */
export const FONTS = {
  pixel: [400, "Silkscreen"],
  hero: [700, "Silkscreen"],
  bold: [700, "Silkscreen"],
} as const;
export type FontRole = keyof typeof FONTS;
const fontStr = (role: FontRole, px: number) => `${FONTS[role][0]} ${px}px ${FONTS[role][1]}, sans-serif`;

/** Device pixels per unit. 2 on screen; raised to 3 when exporting 1080-wide images. */
export const PX = { S: 2 };

// ─── Easing and numbers ───────────────────────────────────────

export const clamp = (x: number) => Math.max(0, Math.min(1, x));
export const outCubic = (x: number) => 1 - Math.pow(1 - x, 3);
export const outQuart = (x: number) => 1 - Math.pow(1 - x, 4);
export const outBack = (x: number) => 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2);
export const inQuad = (x: number) => x * x;
export const easeIO = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const fmt = (n: number) => Math.round(n).toLocaleString(LANG.cur === "pt" ? "pt-BR" : "en-US");

// Deterministic scatter, so a replay looks the same.
let seedV = 7;
export const setSeed = (s: number) => {
  seedV = s;
};
export const rnd = () => (seedV = (seedV * 16807) % 2147483647) / 2147483647;

// ─── Colour ───────────────────────────────────────────────────

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const rgb = (c: string): number[] => (c.startsWith("#") ? hex(c) : (c.match(/\d+/g) ?? []).map(Number));
export const mix = (a: string, b: string, t: number) => {
  const A = rgb(a);
  const B = rgb(b);
  return "rgb(" + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",") + ")";
};
/** The contribution-graph greens, in any accent. */
export const ramp = (acc: string) => ["#1e1e24", mix("#1e1e24", acc, 0.3), mix("#1e1e24", acc, 0.55), mix("#1e1e24", acc, 0.8), acc];

// ─── Elements: their pixels (for motion) and how to draw the real thing ───

export type G = CanvasRenderingContext2D;

export interface Px {
  x: number;
  y: number;
  s: number;
  color: string;
  letter: number;
  r?: number;
}

export interface El {
  px: Px[];
  real: (g: G, dy?: number) => void;
  letters: number;
  box: { x: number; y: number; w: number; h: number };
  width: number;
  /** Bottom edge of the real pixels, in units (set by place). */
  bottom: number;
}

function scratch(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

export function textEl(str: string, size: number, top: number, color: string, { spacing = 0, x = null, font = "pixel" }: { spacing?: number; x?: number | null; font?: FontRole } = {}): El {
  const S = PX.S;
  const c = scratch(W * S * 3, size * 1.4 * S);
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.font = fontStr(font, size * S);
  g.textBaseline = "top";
  g.fillStyle = "#fff";
  if ("letterSpacing" in g) g.letterSpacing = `${spacing * S}px`;
  const w = g.measureText(str).width;
  const x0 = x === null ? Math.round((W * S - w) / 2) : x * S;
  // Draw on the scratch at a safe offset so long words aren't clipped, then shift back.
  const off = W * S;
  g.fillText(str, off + x0, 0);
  const cell = (size * S) / 8;
  const d = g.getImageData(0, 0, c.width, c.height).data;
  const px: Px[] = [];
  for (let y = 0; y + cell <= c.height; y += cell)
    for (let X = x0; X < x0 + w; X += cell) {
      const sx = Math.floor(off + X + cell / 2);
      if (sx < 0 || sx >= c.width) continue;
      const i = (Math.floor(y + cell / 2) * c.width + sx) * 4;
      if (d[i + 3] > 128) px.push({ x: X, y: top * S + y, s: cell, color, letter: 0 });
    }
  // Letters: runs of columns with a blank column between them.
  const cols = [...new Set(px.map((p) => p.x))].sort((a, b) => a - b);
  let letter = 0;
  const of = new Map<number, number>();
  cols.forEach((cx, i) => {
    if (i && cx - cols[i - 1] > cell * 1.5) letter++;
    of.set(cx, letter);
  });
  px.forEach((p) => (p.letter = of.get(p.x) ?? 0));
  const real = (ctx: G, dy = 0) => {
    ctx.font = fontStr(font, size * S);
    ctx.textBaseline = "top";
    ctx.fillStyle = color;
    if ("letterSpacing" in ctx) ctx.letterSpacing = `${spacing * S}px`;
    ctx.fillText(str, x0, top * S + dy);
    if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
  };
  return { px, real, letters: letter + 1, box: { x: x0, y: top * S, w, h: size * S }, width: w / S, bottom: top + size };
}

export function imageEl(img: CanvasImageSource, x: number, y: number, size: number, n = 8): El {
  const S = PX.S;
  const c = scratch(n, n);
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(img, 0, 0, n, n);
  let d: Uint8ClampedArray;
  try {
    d = g.getImageData(0, 0, n, n).data;
  } catch {
    d = new Uint8ClampedArray(n * n * 4).fill(60); // tainted image: grey squares
  }
  const px: Px[] = [];
  const cell = (size / n) * S;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = (j * n + i) * 4;
      px.push({ x: x * S + i * cell, y: y * S + j * cell, s: cell, color: `rgb(${d[k]},${d[k + 1]},${d[k + 2]})`, letter: 0 });
    }
  const real = (ctx: G, dy = 0) => {
    ctx.drawImage(img, x * S, y * S + dy, size * S, size * S);
  };
  return { px, real, letters: 1, box: { x: x * S, y: y * S, w: size * S, h: size * S }, width: size, bottom: y + size };
}

/** Put an element by its real pixels (not its text box). */
export function place(el: El, { left = MARGIN, top = null, cy = null, cx = null, bottom = null }: { left?: number; top?: number | null; cy?: number | null; cx?: number | null; bottom?: number | null }): El {
  const S = PX.S;
  if (!el.px.length) return el;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of el.px) {
    if (p.x < minX) minX = p.x;
    if (p.x + p.s > maxX) maxX = p.x + p.s;
    if (p.y < minY) minY = p.y;
    if (p.y + p.s > maxY) maxY = p.y + p.s;
  }
  const dx = cx !== null ? cx * S - (minX + maxX) / 2 : left * S - minX;
  const dy = top !== null ? top * S - minY : bottom !== null ? bottom * S - maxY : (cy ?? 0) * S - (minY + maxY) / 2;
  el.px.forEach((p) => {
    p.x += dx;
    p.y += dy;
  });
  const real = el.real;
  el.real = (ctx: G, ddy = 0) => {
    ctx.save();
    ctx.translate(dx, dy);
    real(ctx, ddy);
    ctx.restore();
  };
  el.box = { x: el.box.x + dx, y: minY + dy, w: el.box.w, h: maxY - minY };
  el.bottom = (maxY + dy) / S;
  return el;
}

/** Width of an element's real pixels, in units. */
export const wpx = (e: El) => {
  if (!e.px.length) return 0;
  let a = Infinity, b = -Infinity;
  for (const p of e.px) {
    if (p.x < a) a = p.x;
    if (p.x + p.s > b) b = p.x + p.s;
  }
  return (b - a) / PX.S;
};
/** Left edge of an element's real pixels, in units. */
export const lpx = (e: El) => (e.px.length ? Math.min(...e.px.map((p) => p.x)) / PX.S : 0);

/** Font size (on the 8-px grid) at which `str` spans `width` units. */
export function fitSize(str: string, width: number): number {
  const pr = textEl(str, 96, 0, LIME);
  const pw = wpx(pr);
  return Math.max(8, Math.floor((96 * width) / pw / 8) * 8);
}
export const fitTo = (str: string, w: number, max = 120) => Math.min(max, fitSize(str, w));
export function fit(str: string, width: number, color: string): El {
  return textEl(str, fitSize(str, width), 0, color);
}

/** Rule: no story text closer than this to either side of the 360 stage (Sam, 2026-12-02). */
export const TEXT_EDGE = 40;
/** Where every page's first line starts: right under the header (y 20-52), the same on every page. */
export const TOP = 96;

/** Lines closer than TEXT_EDGE to an edge: listed in window.WIDE and warned in dev. */
export function wideCheck(str: string, e: El) {
  if (typeof window === "undefined" || !e.px.length) return;
  const l = lpx(e);
  const r = l + wpx(e);
  if (l < TEXT_EDGE - 0.5 || r > W - TEXT_EDGE + 0.5) {
    const w = window as unknown as { WIDE?: string[] };
    (w.WIDE ??= []).push(`${str} (${Math.round(l)}–${Math.round(r)})`);
    if (process.env.NODE_ENV !== "production") console.warn(`wrapped: text too close to the edge: ${str} (${Math.round(l)}–${Math.round(r)})`);
  }
}

/** A centred line with the story letter spacing. */
export const label = (str: string, size: number, color: string, o: { top?: number; cy?: number; bottom?: number; cx?: number; font?: FontRole }) => {
  const { font = "pixel", ...at } = o;
  const e = place(textEl(str, size, 0, color, { spacing: 1, font }), { cx: W / 2, ...at });
  wideCheck(str, e);
  return e;
};
/** Left-aligned, right-aligned and centred lines (no spacing), for cards. */
export const L = (str: string, size: number, color: string, left: number, top: number, font: FontRole = "pixel") => {
  const e = place(textEl(str, size, 0, color, { font }), { left, top });
  wideCheck(str, e);
  return e;
};
export const R = (str: string, size: number, color: string, right: number, top: number) => {
  const e = textEl(str, size, 0, color);
  place(e, { left: right - wpx(e), top });
  wideCheck(str, e);
  return e;
};
export const C = (str: string, size: number, color: string, top: number) => label(str, size, color, { top });

/** A value that fits `w`: 16, else 12, else cut with "..". */
export function valueEl(str: string, w: number, color = CREAM): El {
  for (const size of [16, 12]) {
    const e = textEl(str, size, 0, color);
    if (wpx(e) <= w) return e;
  }
  let k = str.length;
  while (k > 1 && wpx(textEl(str.slice(0, k) + "..", 12, 0, color)) > w) k--;
  return textEl(str.slice(0, k) + "..", 12, 0, color);
}
/** Cut a string with ".." until it fits `w` at `size`. */
export function cutTo(str: string, size: number, w: number, font: FontRole = "pixel"): string {
  if (wpx(textEl(str, size, 0, CREAM, { font })) <= w) return str;
  let k = str.length;
  while (k > 1 && wpx(textEl(str.slice(0, k) + "..", size, 0, CREAM, { font })) > w) k--;
  return str.slice(0, k) + "..";
}

export const fadeText = (g: G, el: El, t: number, at: number, d = 0.3) => {
  if (t < at) return;
  g.globalAlpha = clamp((t - at) / d);
  el.real(g);
  g.globalAlpha = 1;
};
export const sq = (g: G, x: number, y: number, s: number, color: string, a = 1) => {
  g.globalAlpha = a;
  g.fillStyle = color;
  const z = Math.ceil(s);
  g.fillRect(x, y, z, z);
  g.globalAlpha = 1;
};

// ─── The month city ───────────────────────────────────────────

export const GROUND = 594;

export interface Win {
  dx: number;
  f: number;
  ph: number;
  sp: number;
  r?: number;
}
export interface Bld {
  x: number;
  w: number;
  h: number;
  wins: Win[];
  U: number;
  floors: number;
}

/** The 12 month buildings: heights exact (so close months differ), windows on whole floors. */
export function cityLayout(months: number[]): Bld[] {
  setSeed(5);
  const n = 12, gap = 4, bw = (W - 24 - gap * (n - 1)) / n, max = Math.max(1, ...months), U = 7;
  return months.map((m, i) => {
    const h = Math.max(2 * U, (m / max) * 16 * U) + 3;
    const floors = Math.floor((h - 3) / U);
    const x = 12 + i * (bw + gap);
    const wins: Win[] = [];
    const per = Math.floor((bw - 4) / 6);
    for (let f = 0; f < floors; f++) for (let k = 0; k < per; k++) wins.push({ dx: 3 + k * 6 + (bw - 4 - per * 6) / 2, f, ph: rnd() * 6, sp: 0.3 + rnd() * 1.1 });
    return { x, w: bw, h, wins, U, floors };
  });
}

export interface CityMode {
  /** Share of floors lit, bottom up (0..1). */
  on?: number;
  /** Windows blink on their own. */
  blink?: boolean;
  /** 0..1, how much the building fades back. */
  dim?: number;
}

export function drawCity(g: G, t: number, blds: Bld[], mode: (i: number, t: number) => CityMode, { ground = GROUND, zoom = null, lit = LIME }: { ground?: number; zoom?: { ox: number; oy: number; k: number } | null; lit?: string } = {}) {
  const S = PX.S;
  g.save();
  if (zoom) {
    g.translate(zoom.ox * S, zoom.oy * S);
    g.scale(zoom.k, zoom.k);
    g.translate(-zoom.ox * S, -zoom.oy * S);
  }
  g.fillStyle = RAISED;
  g.fillRect(-W * S, ground * S, W * 3 * S, (H - ground + 200) * S);
  g.fillStyle = BORDER;
  g.fillRect(-W * S, ground * S, W * 3 * S, 3 * S);
  blds.forEach((b, i) => {
    const m = mode(i, t);
    g.globalAlpha = 1 - 0.65 * (m.dim ?? 0);
    g.fillStyle = BODY;
    g.fillRect(b.x * S, (ground - b.h) * S, b.w * S, b.h * S);
    for (const w of b.wins) {
      const on = m.blink ? Math.sin(t * w.sp + w.ph) > -0.1 : (w.f + 0.5) / b.floors < (m.on ?? 0);
      g.fillStyle = on ? lit : DIM;
      g.fillRect((b.x + w.dx) * S, (ground - (w.f + 1) * b.U + 2) * S, 3 * S, 3 * S);
    }
    g.globalAlpha = 1;
  });
  g.restore();
}

/** One tower with a random share of lit windows (cards). */
export function towerAt(g: G, x: number, ground: number, w: number, h: number, acc: string, { lit = 0.65, body = BODY, off = DIM, sd = 1 }: { lit?: number; body?: string; off?: string; sd?: number } = {}) {
  const S = PX.S;
  g.fillStyle = body;
  g.fillRect(x * S, (ground - h) * S, w * S, h * S);
  setSeed(90 + sd);
  const per = Math.floor((w - 4) / 6);
  for (let f = 0; f * 7 + 10 <= h; f++)
    for (let k = 0; k < per; k++) {
      g.fillStyle = rnd() < lit ? acc : off;
      g.fillRect((x + 3 + k * 6 + (w - 4 - per * 6) / 2) * S, (ground - 9 - f * 7) * S, 3 * S, 3 * S);
    }
}

/** Load the pixel font before measuring anything. */
const FONT_CSS = "https://fonts.googleapis.com/css2?family=Silkscreen:wght@400;700&display=swap";

/** Adds the story fonts' stylesheet once and waits for it. */
// One load shared by every caller: a second caller that found the <link> already in the page used
// to go on before the sheet had loaded, and drew its cards in the fallback font.
let sheet: Promise<void> | null = null;
function fontSheet(): Promise<void> {
  if (sheet) return sheet;
  const found = document.querySelector<HTMLLinkElement>(`link[href="${FONT_CSS}"]`);
  sheet = new Promise((done) => {
    if (found?.sheet) return done();
    const l = found ?? document.createElement("link");
    l.addEventListener("load", () => done());
    l.addEventListener("error", () => done());
    if (!found) {
      l.rel = "stylesheet";
      l.href = FONT_CSS;
      document.head.appendChild(l);
    }
  });
  return sheet;
}

export async function fontReady() {
  if (typeof document === "undefined") return;
  try {
    await fontSheet();
    await Promise.all([
      document.fonts.load(`20px ${FONT}`, "Aã çé"),
      document.fonts.load(`96px ${FONT}`, "Aã çé"),
      ...(Object.keys(FONTS) as FontRole[]).map((r) => document.fonts.load(fontStr(r, 20), "Aã çé")),
    ]);
  } catch {
    /* fall back to whatever is there */
  }
}

/** The dev's avatar, CORS-clean so the canvas can be exported. */
export function loadAvatar(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => {
      // An empty 1x1 keeps the cards drawable.
      const c = document.createElement("canvas");
      c.width = c.height = 1;
      const fallback = new Image();
      fallback.src = c.toDataURL();
      fallback.onload = () => resolve(fallback);
    };
    img.src = url;
  });
}
