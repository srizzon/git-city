import { TOP, CREAM, DIM, H, LIME, LV, MARGIN, MUTED, PX, W, clamp, easeIO, label, outBack, place, rnd, setSeed, textEl, tr, type El, type G } from "../core";
import type { StoryDef } from "../story";
import { faceSrc, fitLabel } from "./helpers-a";
import { wrapLines } from "./helpers-c";
import { ambient } from "../scene";
import { hit, pops, riser, text } from "../sound";

const fade = (g: G, el: El, a: number) => {
  if (a <= 0) return;
  g.globalAlpha = Math.min(1, a);
  el.real(g);
  g.globalAlpha = 1;
};

// The life chapter: you against last year. Every scene is a piece of the city.



/** The avatar at `n`x`n` pixels on its own canvas, optionally in greys. */
function pixFace(img: HTMLImageElement, n: number, grey: boolean): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(faceSrc(img), 0, 0, n, n);
  if (grey) {
    try {
      const d = g.getImageData(0, 0, n, n);
      for (let i = 0; i < d.data.length; i += 4) {
        const l = 0.3 * d.data[i] + 0.59 * d.data[i + 1] + 0.11 * d.data[i + 2];
        d.data[i] = d.data[i + 1] = d.data[i + 2] = 40 + l * 0.45;
      }
      g.putImageData(d, 0, 0);
    } catch {
      g.fillStyle = DIM;
      g.fillRect(0, 0, n, n);
    }
  }
  return c;
}

function growthLine(r: number) {
  if (r >= 5) return tr("2025 you is still processing this.", "O você de 2025 tá processando até agora.");
  if (r >= 3) return tr("2025 you wouldn't recognize you.", "O você de 2025 não te reconheceria.");
  if (r >= 2) return tr("Doubled. 2025 you got left behind.", "Dobrou. O você de 2025 ficou pra trás.");
  return tr("Going up. Slowly, but up.", "Subindo. Devagar, mas subindo.");
}

// You against last year: last year's you, small, grey and low-res, next to this year's you,
// big and sharp, growing. Then the multiple
// lands with a line that says what it means. Made to be posted: the face is the hero.
export const growth: StoryDef = {
  id: "growth",
  when: (v) => !!v.x && (v.x.lastYear ?? 0) >= 20 && v.total >= (v.x.lastYear ?? 0) * 1.2,
  // "1,3x" is not a flex; twice last year is.
  shareIf: (v) => v.total >= (v.x?.lastYear ?? Infinity) * 2,
  make({ v, img }) {
    const last = v.x!.lastYear!;
    const ratio = v.total / last;
    const r1 = ratio.toFixed(1);
    const times = ratio >= 10 || r1.endsWith(".0") ? `${Math.round(ratio)}x` : `${r1.replace(".", tr(".", ","))}x`;
    const head = label(tr(`Compared to ${v.year - 1}`, `Comparado com ${v.year - 1}`), 16, CREAM, { top: TOP, font: "bold" });
    // The faces stand on one line; their sizes keep the real proportion, within reason.
    const BIG = 176, small = Math.max(28, Math.min(80, Math.round(BIG / ratio))), GAPX = 22, BASE = 312;
    const x0 = (W - (small + GAPX + BIG)) / 2, xBig = x0 + small + GAPX;
    const ghost = pixFace(img, 8, true);
    // Sharper step by step, ending on the photo itself.
    const sharp: CanvasImageSource[] = [...[8, 12, 16, 24].map((n) => pixFace(img, n, false)), faceSrc(img)];
    const yr1 = place(textEl(String(v.year - 1), 12, 0, MUTED), { cx: x0 + small / 2, top: BASE + 12 });
    const yr2 = place(textEl(String(v.year), 12, 0, LIME), { cx: xBig + BIG / 2, top: BASE + 12 });
    const big = fitLabel(times, [96, 64], LIME, { top: BASE + 44 });
    const lines = wrapLines(growthLine(ratio), 16, W - 2 * MARGIN - 24, 2);
    const joke = lines.map((l, i) => label(l, 16, CREAM, { top: big.bottom + 24 + i * 26 }));
    const amb = ambient(9);
    const GHOST = 0.3, G0 = 0.8, G1 = 2.1, POP = 2.3, POP_DUR = 0.35, JOKE = 0.4;
    // The multiple's outBack first reaches full size 5/12 of the way in, then overshoots.
    const LAND = POP + POP_DUR * (5 / 12);
    // A burst of commit squares falls while the face grows and leaves through the bottom;
    // then a light drizzle keeps going. Nothing piles up.
    setSeed(42);
    const burst = Array.from({ length: 260 }, () => ({ x: Math.floor(rnd() * 72) * 5, at: G0 + rnd() * 1.4, lv: 1 + Math.floor(rnd() * 4), v: 380 + rnd() * 300, s: rnd() < 0.3 ? 6 : 4 }));
    const drizzle = Array.from({ length: 26 }, () => ({ x: Math.floor(rnd() * 72) * 5, ph: rnd() * 4, lv: 1 + Math.floor(rnd() * 3), v: 70 + rnd() * 60, s: rnd() < 0.3 ? 4 : 2 }));
    const face = (g: G, src: CanvasImageSource, x: number, size: number, a: number) => {
      if (a <= 0) return;
      const S = PX.S;
      g.globalAlpha = Math.min(1, a);
      // Pixel steps stay hard-edged; the real photo is scaled smoothly.
      g.imageSmoothingEnabled = !(src instanceof HTMLCanvasElement);
      g.drawImage(src, Math.round(x * S), Math.round((BASE - size) * S), Math.round(size * S), Math.round(size * S));
      g.globalAlpha = 1;
      g.imageSmoothingEnabled = true;
    };
    return {
      end: POP + 0.9,
      // The headline, last year's face, the commits pouring while this year's face grows into the
      // multiple landing, then the line under it.
      cues: [
        text(0.05, 2),
        ...pops([GHOST], 0.5),
        { at: G0, sfx: "scatter", gain: 0.5 },
        riser(LAND, LAND - G0, 0.7),
        hit(LAND, "punch"),
        text(POP + JOKE, 4, 0.6),
      ],
      draw(g, t) {
        const S = PX.S;
        for (const d of burst) {
          const y = -8 + (t - d.at) * d.v;
          if (t < d.at || y > H) continue;
          g.fillStyle = LV[d.lv];
          g.fillRect(d.x * S, y * S, d.s * S, d.s * S);
        }
        if (t > G1) {
          g.globalAlpha = clamp((t - G1) / 0.6) * 0.8;
          for (const d of drizzle) {
            g.fillStyle = LV[d.lv];
            g.fillRect(d.x * S, (((t * d.v + d.ph * 160) % (H + 20)) - 10) * S, d.s * S, d.s * S);
          }
          g.globalAlpha = 1;
        }
        amb(g, t, -8);
        fade(g, head, t / 0.3);
        face(g, ghost, x0, small, (t - GHOST) / 0.3);
        fade(g, yr1, (t - GHOST) / 0.3);
        // This year's face grows from last year's size and gets sharper as it goes.
        const gk = easeIO(clamp((t - G0) / (G1 - G0)));
        const size = small + (BIG - small) * gk;
        face(g, sharp[Math.min(sharp.length - 1, Math.floor(gk * sharp.length))], xBig + (BIG - size) / 2, size, (t - G0 + 0.1) / 0.2);
        fade(g, yr2, (t - G0) / 0.3);
        const pk = outBack(clamp((t - POP) / POP_DUR));
        if (t > POP) {
          g.save();
          const cx = (W / 2) * S, cy = big.box.y + big.box.h / 2;
          g.translate(cx, cy);
          g.scale(0.5 + 0.5 * pk, 0.5 + 0.5 * pk);
          g.translate(-cx, -cy);
          fade(g, big, (t - POP) / 0.15);
          g.restore();
        }
        joke.forEach((e, i) => fade(g, e, (t - POP - JOKE - i * 0.1) / 0.3));
      },
    };
  },
};
