import { BORDER, CREAM, MUTED, PX, RAISED, W, clamp, cutTo, imageEl, label, loadAvatar, place, textEl, wpx, type El, type FontRole, type G, LANG } from "../core";
import { faceSrc } from "./helpers-a";

// Shared bits of the story chapter built on the extras (commits, people, the city).

/** A commit title as the pixel font can print it: no emoji, no gitmoji codes, single spaces. */
export function clean(msg: string): string {
  return msg
    .replace(/:[a-z0-9_+-]+:/g, "")
    .replace(/[^\p{L}\p{N}\p{P}\p{Zs}+=<>$^`|~]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * A commit message laid out to look good at any length: the conventional prefix dropped
 * ("docs: ", "feat(api)!: "), quoted, 16 units on up to 2 balanced lines, else 12 units on up
 * to 3, else cut at a word with "...". Never cut mid-word unless one word is wider than a line.
 * No lines when nothing printable is left.
 */
export function fitMessage(raw: string, maxW: number, ladder: readonly (readonly [number, number])[] = [[16, 2], [12, 3]], font: FontRole = "pixel"): { lines: string[]; size: number } {
  const body = clean(raw).replace(/^[a-z]+(\([^)]*\))?!?:\s+(?=\S)/i, "");
  // Nothing printable (an emoji-only commit): no message line at all.
  if (!body) return { lines: [], size: 16 };
  const msg = body;
  const w = (s: string, size: number) => wpx(textEl(s, size, 0, CREAM, { spacing: 1, font }));
  for (const [size, max] of ladder) {
    const lines = balance(`"${msg}"`, size, maxW, max, font);
    if (lines) return { lines, size };
  }
  // Too long even small: as many words as fit on 3 lines at 12, then "...".
  const words = msg.split(" ");
  for (let n = words.length - 1; n >= 1; n--) {
    const lines = balance(`"${words.slice(0, n).join(" ")}..."`, 12, maxW, 3, font);
    if (lines) return { lines, size: 12 };
  }
  return { lines: [cutTo(`"${msg}`, 12, maxW - w('"', 12)) + '"'], size: 12 };
}

/** Our own copy (not a commit message) on even lines: the first size in `ladder` that fits. No quotes. */
export function fitLines(str: string, maxW: number, ladder: readonly (readonly [number, number])[] = [[16, 2], [12, 3]], font: FontRole = "pixel"): { lines: string[]; size: number } {
  for (const [size, max] of ladder) {
    const lines = balance(str, size, maxW, max, font);
    if (lines) return { lines, size };
  }
  const [size, max] = ladder[ladder.length - 1];
  return { lines: balance(str, size, 1e9, max, font) ?? [str], size };
}

/** Greedy wrap at the narrowest width that still fits in `max` lines, so lines come out even. Null if it can't fit. */
function balance(str: string, size: number, maxW: number, max: number, font: FontRole = "pixel"): string[] | null {
  const w = (s: string) => wpx(textEl(s, size, 0, CREAM, { spacing: 1, font }));
  const words = str.split(" ").filter(Boolean);
  const wrap = (lim: number) => {
    const out: string[] = [];
    let cur = "";
    for (const word of words) {
      const next = cur ? `${cur} ${word}` : word;
      if (w(next) <= lim || !cur) cur = next;
      else {
        out.push(cur);
        cur = word;
      }
    }
    if (cur) out.push(cur);
    return out;
  };
  const full = wrap(maxW);
  if (full.length > max || full.some((l) => w(l) > maxW)) return null;
  let lo = 0, hi = maxW;
  for (let k = 0; k < 10; k++) {
    const mid = (lo + hi) / 2;
    const t = wrap(mid);
    if (t.length <= full.length && t.every((l) => w(l) <= mid)) hi = mid;
    else lo = mid;
  }
  return wrap(hi);
}

/** Words into lines of at most `maxW` units at `size`; the last line is cut with ".." when it runs over. */
export function wrapLines(str: string, size: number, maxW: number, maxLines: number): string[] {
  const w = (s: string) => wpx(textEl(s, size, 0, CREAM));
  const words = str.split(" ").filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (let i = 0; i < words.length; i++) {
    const next = cur ? `${cur} ${words[i]}` : words[i];
    if (w(next) <= maxW) {
      cur = next;
      continue;
    }
    if (cur) lines.push(cur);
    cur = words[i];
    if (lines.length === maxLines - 1) {
      cur = words.slice(i).join(" ");
      break;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) lines.length = maxLines;
  return lines.map((l) => (w(l) > maxW ? cutTo(l, size, maxW) : l));
}

/** Centred lines stacked from `top`, `gap` units apart. */
export function stack(lines: string[], size: number, color: string, top: number, gap = 8): El[] {
  let y = top;
  return lines.map((l) => {
    const e = label(l, size, color, { top: y });
    y = e.bottom + gap;
    return e;
  });
}

/** Draws `el` revealed left to right up to share `k` (0-1), the typing look. */
export function reveal(g: G, el: El, k: number) {
  if (k <= 0) return;
  const S = PX.S;
  if (k >= 1) return el.real(g);
  g.save();
  g.beginPath();
  g.rect(el.box.x, el.box.y - 4 * S, el.box.w * k, el.box.h + 8 * S);
  g.clip();
  el.real(g);
  g.restore();
}

/** Typed lines, one after another, at `cps` characters a second. Returns when the last one ends. */
export function typer(els: El[], lens: number[], start: number, cps = 28) {
  const total = lens.reduce((a, b) => a + b, 0);
  const end = start + total / cps;
  const draw = (g: G, t: number) => {
    let chars = Math.max(0, (t - start) * cps);
    for (let i = 0; i < els.length; i++) {
      const k = lens[i] ? clamp(chars / lens[i]) : 1;
      reveal(g, els[i], k);
      if (k < 1) {
        // The cursor at the typing edge.
        const S = PX.S, e = els[i];
        if (chars > 0 && Math.floor(t * 4) % 2 === 0) {
          g.fillStyle = CREAM;
          g.fillRect(e.box.x + e.box.w * k + 2 * S, e.box.y, 6 * S, e.box.h);
        }
        break;
      }
      chars -= lens[i];
    }
  };
  return { end, draw };
}

/** A panel in the stories' look. */
export function panel(g: G, x: number, y: number, w: number, h: number, edge = BORDER) {
  const S = PX.S;
  g.fillStyle = RAISED;
  g.fillRect(x * S, y * S, w * S, h * S);
  g.strokeStyle = edge;
  g.lineWidth = 3 * S;
  g.strokeRect(x * S, y * S, w * S, h * S);
}

/** Someone else's face, drawn once it loads (a grey square until then). */
export function remoteFace(url: string) {
  let img: CanvasImageSource | null = null;
  loadAvatar(url).then((im) => (img = faceSrc(im)));
  return (g: G, x: number, y: number, size: number) => {
    const S = PX.S;
    if (img) g.drawImage(img, x * S, y * S, size * S, size * S);
    else {
      g.fillStyle = BORDER;
      g.fillRect(x * S, y * S, size * S, size * S);
    }
  };
}

/** The dev's own face as an element. */
export const ownFace = (img: HTMLImageElement, x: number, y: number, size: number) => imageEl(faceSrc(img), x, y, size);

/** Centre x for a run of elements laid side by side. */
export function row(els: El[], top: number, gap = 10): El[] {
  const total = els.reduce((s, e) => s + wpx(e), 0) + gap * (els.length - 1);
  let x = (W - total) / 2;
  return els.map((e) => {
    const p = place(e, { left: x, top });
    x += wpx(e) + gap;
    return p;
  });
}

export const ordinal = (n: number) => {
  if (LANG.cur === "pt") return `${n}º`;
  const s = n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th";
  return `${n}${n % 10 > 3 ? "th" : s}`;
};

export { MUTED };
