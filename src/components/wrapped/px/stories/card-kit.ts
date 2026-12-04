import { BORDER, MUTED, PX, SAFE_T, TEXT_EDGE, W, loadAvatar, textEl, place, wpx, type El, type FontRole, type G } from "../core";

// Shared parts for the share cards each story designs for itself (Instagram 9:16, story units).
// The rules every card keeps:
//   - text and objects on the grid, x 40 to 320;
//   - everything inside Instagram's safe zone (y 83-527); the link sits at y 513 (cards.ts foot);
//   - vertical rhythm measured on capital letters, not on accents: 32 from the label to the hero,
//     16 between the hero's lines, 32 before the object.

export const MAXW = W - 2 * TEXT_EDGE;
export const RIGHT = W - TEXT_EDGE;
/** Cap top of every card's label. */
export const LABEL_Y = SAFE_T + 12;

export interface Txt {
  el: El;
  /** Cap line and baseline in units, so spacing ignores accents (Ç, Õ) and descenders. */
  top: number;
  bottom: number;
  left: number;
  right: number;
  draw: (g: G) => void;
}

/** Text placed by its capital letters: `top` is where the caps start. Centred by default. */
export function text(str: string, size: number, color: string, pos: { top: number; cx?: number; left?: number; right?: number }, font: FontRole = "pixel"): Txt {
  const ref = textEl("H", size, 0, color, { font });
  const capT = Math.min(...ref.px.map((p) => p.y)), capB = Math.max(...ref.px.map((p) => p.y + p.s));
  const el = textEl(str, size, 0, color, { font });
  const inkT = el.px.length ? Math.min(...el.px.map((p) => p.y)) : capT;
  const w = wpx(el);
  const left = pos.left ?? (pos.right != null ? pos.right - w : (pos.cx ?? W / 2) - w / 2);
  const S = PX.S;
  place(el, { left, top: pos.top - (capT - inkT) / S });
  return { el, top: pos.top, bottom: pos.top + (capB - capT) / S, left, right: left + w, draw: (g) => el.real(g) };
}

/** Width of a string at a size, in units. */
export const widthOf = (str: string, size: number, font: FontRole = "pixel") => wpx(textEl(str, size, 0, "#fff", { font }));

/** The biggest size from `sizes` at which `str` fits `room`. */
export const fitIn = (str: string, room: number, sizes: number[], font: FontRole = "pixel") => sizes.find((z) => widthOf(str, z, font) <= room) ?? sizes[sizes.length - 1];

/** The card's first-person label on top, in the accent. */
export const cardLabel = (str: string, acc: string, pos: { cx?: number; left?: number } = {}) => text(str, 12, acc, { top: LABEL_Y, ...pos }, "bold");

export function rect(g: G, x: number, y: number, w: number, h: number, c: string, a = 1) {
  if (w <= 0 || h <= 0 || a <= 0) return;
  const S = PX.S;
  g.globalAlpha = Math.min(1, a);
  g.fillStyle = c;
  const x0 = Math.round(x * S), y0 = Math.round(y * S);
  g.fillRect(x0, y0, Math.round((x + w) * S) - x0, Math.round((y + h) * S) - y0);
  g.globalAlpha = 1;
}

/** Two small facts on one line: the first flush left at x 40, the second flush right at x 320. */
export function statRow(g: G, y: number, pairs: [string, string][], ink: string, soft = MUTED) {
  pairs.slice(0, 2).forEach(([l, v], i) => {
    const pos = i === 0 ? { left: TEXT_EDGE } : { right: RIGHT };
    text(l, 8, soft, { top: y, ...pos }, "bold").draw(g);
    text(v, 16, ink, { top: y + 16, ...pos }, "bold").draw(g);
  });
}

/** A hairline across the grid. */
export const rule = (g: G, y: number, c = BORDER) => rect(g, TEXT_EDGE, y, MAXW, 1, c);

// Other people's avatars, loaded once per URL; cards wait on `ready` before they draw.
const faces = new Map<string, { img: HTMLImageElement | null; ready: Promise<unknown> }>();
export function face(url: string) {
  let f = faces.get(url);
  if (!f) {
    const e: { img: HTMLImageElement | null; ready: Promise<unknown> } = { img: null, ready: Promise.resolve() };
    e.ready = loadAvatar(url).then((im) => (e.img = im));
    faces.set(url, e);
    f = e;
  }
  return f;
}
/** A face, the photo as it is: smooth, at the card's full resolution (pixelating it made people look broken). */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function pixFace(g: G, src: CanvasImageSource | null, x: number, y: number, size: number, _n = 24) {
  const S = PX.S;
  if (!src || (src instanceof HTMLImageElement && src.naturalWidth <= 1)) {
    rect(g, x, y, size, size, BORDER);
    return;
  }
  const was = g.imageSmoothingEnabled, q = g.imageSmoothingQuality;
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = "high";
  g.drawImage(src, Math.round(x * S), Math.round(y * S), Math.round(size * S), Math.round(size * S));
  g.imageSmoothingEnabled = was;
  g.imageSmoothingQuality = q;
}
export function framedFace(g: G, src: CanvasImageSource | null, x: number, y: number, size: number, frame: string, b = 4, n = 24) {
  rect(g, x - b, y - b, size + 2 * b, size + 2 * b, frame);
  pixFace(g, src, x, y, size, n);
}

/** A percent sign drawn as a 5x5 bitmap (neither pixel font draws a clean "%"), bottom-left at (x, bottom). */
export function pctSign(g: G, x: number, bottom: number, unit: number, c: string) {
  const P = ["##..#", "##.#.", "..#..", ".#.##", "#..##"];
  P.forEach((r, j) => [...r].forEach((ch, i) => ch === "#" && rect(g, x + i * unit, bottom - 5 * unit + j * unit, unit, unit, c)));
}
