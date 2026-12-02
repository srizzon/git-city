import { BORDER, MARGIN, W, cutTo, label, place, textEl, wpx, type El } from "../core";

/** The avatar, or a plain grey square when it failed to load (loadAvatar hands back a 1x1). */
export function faceSrc(img: HTMLImageElement): CanvasImageSource {
  if (img.naturalWidth > 1) return img;
  const c = document.createElement("canvas");
  c.width = c.height = 8;
  const g = c.getContext("2d")!;
  g.fillStyle = BORDER;
  g.fillRect(0, 0, 8, 8);
  return c;
}

/** A centred story line at the first size that keeps it 28 units from both edges; cut with ".." at the last. */
export function fitLabel(str: string, sizes: number[], color: string, o: { top?: number; cy?: number; bottom?: number }): El {
  const full = W - 2 * MARGIN;
  for (const size of sizes) {
    const e = place(textEl(str, size, 0, color, { spacing: 1 }), { cx: W / 2, ...o });
    if (wpx(e) <= full) return label(str, size, color, o);
  }
  const last = sizes[sizes.length - 1];
  return label(cutTo(str, last, full - 8), last, color, o);
}

export const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);
