import { BORDER, CREAM, LIME, LV, MUTED, PX, W, clamp, easeIO, fmt, imageEl, label, outBack, outCubic, rnd, setSeed, tr, type El, type G } from "../core";
import { ambient } from "../scene";
import { hit, pops, riser, text, ticks } from "../sound";
import type { StoryDef } from "../story";
import type { Proof } from "../view";
import { faceSrc, fitLabel } from "./helpers-a";
import { remoteFace, stack } from "./helpers-c";

// Opening (approved 2026-12-02): "N devs already unwrapped their 2026. Now it's your turn."
// Few devs so far (launch days): a wall of the latest faces with one empty slot, your face drops in.
// Many: the city map from above lights one lot per dev, the camera dives into your dark lot and it
// opens into your face, with the city's commits drifting behind it.

/** Under this many, the count is too small to brag about: the wall of faces and the first-ones line. */
const FEW = 500;

const fade = (g: G, el: El, a: number) => {
  if (a <= 0) return;
  g.globalAlpha = Math.min(1, a);
  el.real(g);
  g.globalAlpha = 1;
};

/** The count climbing from 0 to `total` between t0 and t1, one label per value, made once. */
function counter(total: number, t0: number, t1: number, top: number) {
  const cache = new Map<number, El>();
  const at = (n: number) => {
    if (!cache.has(n)) cache.set(n, label(fmt(n), 48, LIME, { top, font: "hero" }));
    return cache.get(n)!;
  };
  return {
    value: (t: number) => Math.round(total * outCubic(clamp((t - t0) / (t1 - t0)))),
    draw(g: G, t: number) {
      if (t < t0) return;
      at(this.value(t)).real(g);
    },
  };
}

/** "devs already unwrapped their 2026." or, on launch day, the first-ones line. Two lines, centred. */
function proofLines(total: number, year: number, top: number) {
  const lines =
    total >= FEW
      ? [tr("devs already unwrapped", "devs já abriram"), tr(`their ${year}.`, `o seu ${year}.`)]
      : [tr("Only a few devs", "Pouca gente chegou"), tr("got here before you.", "aqui antes de você.")];
  return stack(lines, 16, CREAM, top, 10);
}

/** Few devs so far: their faces fill a wall, one slot stays empty and yours drops into it. */
function queue(proof: Proof): StoryDef["make"] {
  return ({ v, img }) => {
    // A 5x5 grid, every tile on it. The others fill it in reading order, each row centred, and
    // your slot comes right after the last one; a full wall keeps your slot dead centre.
    const COLS = 5, F = 44, GAP = 8, MAXN = COLS * COLS - 1;
    const many = proof.total >= FEW;
    const others = Math.min(MAXN, Math.max(0, proof.total));
    const full = others >= MAXN;
    // Real faces where there are some; the other tiles are devs we can't show, as plain squares.
    const real = proof.faces.slice(0, 20).map((u) => remoteFace(u));
    const rows = Math.ceil((others + 1) / COLS);
    const top = 300 - (rows * F + (rows - 1) * GAP) / 2 + 20;
    const cell = (i: number, n: number) => {
      const r = Math.floor(i / COLS), inRow = Math.min(COLS, n - r * COLS);
      const rowW = inRow * F + (inRow - 1) * GAP;
      return { x: (W - rowW) / 2 + (i % COLS) * (F + GAP), y: top + r * (F + GAP) };
    };
    setSeed(3);
    const order = Array.from({ length: others }, (_, i) => ({ i, o: rnd() })).sort((a, b) => a.o - b.o);
    const tiles: { x: number; y: number; at: number; face: number; lv: number }[] = [];
    const centre = Math.floor(MAXN / 2);
    order.forEach(({ i }, k) => {
      const at = full ? (i >= centre ? i + 1 : i) : i; // a full wall leaves the centre for you
      const p = cell(at, full ? MAXN + 1 : others + 1);
      tiles.push({ ...p, at: 0.5 + (k / Math.max(1, others)) * 2.0, face: i < real.length ? i : -1, lv: 1 + Math.floor(rnd() * 3) });
    });
    const mine = cell(full ? centre : others, full ? MAXN + 1 : others + 1);
    const gridBottom = top + rows * (F + GAP) - GAP;
    const T0 = 0.5, T1 = 2.6, NEXT = 3.0, DROP = 3.4;
    const count = counter(proof.total, T0, T1, 84);
    const lines = proofLines(proof.total, v.year, many ? 144 : 120);
    const next = fitLabel(tr("Now it's your turn.", "Agora é a sua vez."), [24, 16], CREAM, { top: gridBottom + 28, font: "bold" });
    const sx = mine.x, sy = mine.y;
    return {
      end: DROP + 0.6,
      // The line, a pop per face walking up the scale, the count ticking, your face landing in its
      // slot (outBack over 0.35 s first reaches it 5/12 of the way in), then the call.
      cues: [
        text(T0, 2),
        ...pops(tiles.map((q) => q.at).sort((a, b) => a - b), 0.55),
        ...(many ? ticks(T0, T1, (t) => count.value(t), 0.45) : []),
        riser(DROP + 0.35 * (5 / 12), 0.6, 0.6),
        hit(DROP + 0.35 * (5 / 12), "lock"),
        text(NEXT, 4, 0.7),
      ],
      draw(g, t) {
        const S = PX.S;
        for (const q of tiles) {
          const k = outBack(clamp((t - q.at) / 0.25));
          if (k <= 0) continue;
          const x = q.x, y = q.y;
          const s = F * k, o = (F - s) / 2;
          if (q.face >= 0) real[q.face](g, x + o, y + o, s);
          else {
            g.fillStyle = LV[q.lv];
            g.fillRect((x + o) * S, (y + o) * S, s * S, s * S);
          }
        }
        // The empty slot: a dashed outline that blinks until your face lands.
        if (t > 0.5 && t < DROP + 0.25) {
          g.strokeStyle = Math.floor(t * 2.5) % 2 ? LIME : BORDER;
          g.lineWidth = 2 * S;
          g.setLineDash([4 * S, 3 * S]);
          g.strokeRect(sx * S, sy * S, F * S, F * S);
          g.setLineDash([]);
        }
        if (t > DROP) {
          const k = outBack(clamp((t - DROP) / 0.35));
          const y = sy - 120 * (1 - k);
          g.drawImage(faceSrc(img), sx * S, y * S, F * S, F * S);
          g.strokeStyle = LIME;
          g.lineWidth = 3 * S;
          g.strokeRect((sx - 2) * S, (y - 2) * S, (F + 4) * S, (F + 4) * S);
        }
        if (many) count.draw(g, t);
        lines.forEach((e) => fade(g, e, (t - T0) / 0.4));
        fade(g, next, (t - NEXT) / 0.3);
      },
    };
  };
}

/** Many devs: the city from above, a lot lights per dev, the camera dives into yours. */
function map(proof: Proof): StoryDef["make"] {
  return ({ v, img }) => {
    // 7x7 square blocks of 5x5 lots, a one-lot street between them; centred under the text.
    const D = 4, STEP = 7, BLOCKS = 7, COLS = BLOCKS * 6 - 1, ROWS = COLS;
    const SIDE = (COLS - 1) * STEP + D;
    const OX = Math.round((W - SIDE) / 2), OY = 238;
    const MC = Math.floor(COLS / 2), MR = Math.floor(ROWS / 2);
    const many = proof.total >= FEW;
    setSeed(17);
    // Blocks of lots with streets between them, like the city map.
    const dots: { x: number; y: number; at: number; lit: boolean }[] = [];
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        if (c % 6 === 5 || r % 6 === 5 || (c === MC && r === MR)) continue;
        dots.push({ x: OX + c * STEP, y: OY + r * STEP, at: 0, lit: false });
      }
    const share = many ? 0.85 : Math.max(0.02, proof.total / FEW);
    const T0 = 0.4, T1 = 2.4, ZOOM0 = 2.8, ZOOM1 = 4.0;
    dots.forEach((d) => {
      d.lit = rnd() < share;
      d.at = T0 + rnd() * (T1 - T0);
    });
    const mx = OX + MC * STEP + D / 2, my = OY + MR * STEP + D / 2;
    const count = counter(proof.total, T0, T1, 84);
    const lines = proofLines(proof.total, v.year, many ? 144 : 120);
    const FACE = 160;
    const face = imageEl(faceSrc(img), (W - FACE) / 2, 200, FACE);
    // The face at 16x16, so the dive shows it in big pixels.
    const pix = document.createElement("canvas");
    pix.width = pix.height = 16;
    pix.getContext("2d")!.drawImage(faceSrc(img), 0, 0, 16, 16);
    const next = fitLabel(tr("Now it's your turn.", "Agora é a sua vez."), [24, 16], CREAM, { top: 400, font: "bold" });
    const who = label("@" + v.login, 12, MUTED, { top: 440 });
    const amb = ambient(23);
    return {
      end: ZOOM1 + 0.6,
      // The line, the lots lighting with the count, the camera diving into your lot, your face
      // locking in when the dive ends, then the call.
      cues: [
        text(T0, 2),
        { at: T0, sfx: "scatter", gain: 0.55 },
        ...(many ? ticks(T0, T1, (t) => count.value(t), 0.4) : []),
        { at: ZOOM0, sfx: "dive", gain: 0.8 },
        hit(ZOOM1, "lock"),
        text(ZOOM1 + 0.15, 4, 0.7),
      ],
      draw(g, t) {
        const S = PX.S;
        const z = easeIO(clamp((t - ZOOM0) / (ZOOM1 - ZOOM0)));
        // The camera: from the whole map to your dot filling the face's square.
        const K = 1 + z * (FACE / D - 1);
        const tx = W / 2 + (mx - W / 2) * (1 - z), ty = 280 + (my - 280) * (1 - z);
        g.save();
        g.translate(tx * S, ty * S);
        g.scale(K, K);
        g.translate(-mx * S, -my * S);
        // The neighbours fade out as the camera gets close, so only your lot is left.
        g.globalAlpha = 1 - clamp((z - 0.55) / 0.35);
        for (const d of dots) {
          g.fillStyle = d.lit && t > d.at ? (t - d.at < 0.15 ? CREAM : LV[3]) : "#1e1e24";
          g.fillRect(d.x * S, d.y * S, D * S, D * S);
        }
        g.globalAlpha = 1;
        // Your lot: dark, then your face shows through it as the camera dives in.
        g.fillStyle = "#2a2a30";
        g.fillRect((mx - D / 2) * S, (my - D / 2) * S, D * S, D * S);
        const fz = clamp((z - 0.35) / 0.5);
        if (fz > 0) {
          g.globalAlpha = fz;
          g.imageSmoothingEnabled = false;
          g.drawImage(pix, (mx - D / 2) * S, (my - D / 2) * S, D * S, D * S);
          g.imageSmoothingEnabled = true;
          g.globalAlpha = 1;
        }
        g.restore();
        // Text over the map, gone when the camera dives.
        const ta = 1 - clamp((t - ZOOM0) / 0.3);
        if (ta > 0) {
          g.globalAlpha = ta;
          if (many) count.draw(g, t);
          lines.forEach((e) => fade(g, e, ((t - T0) / 0.4) * ta));
          g.globalAlpha = 1;
        }
        // At the end of the dive the dot is your face, drawn as its pixels.
        if (z >= 1) {
          // Behind the face: the city's little commits drifting up.
          g.save();
          g.globalAlpha = clamp((t - ZOOM1) / 0.6);
          amb(g, t, -10);
          g.restore();
          fade(g, face, (t - ZOOM1) / 0.25);
          // Your lot, picked: the same lime frame as your slot in the wall of faces.
          const fa = clamp((t - ZOOM1 - 0.1) / 0.2);
          if (fa > 0) {
            g.globalAlpha = fa;
            g.strokeStyle = LIME;
            g.lineWidth = 3 * S;
            g.strokeRect(((W - FACE) / 2 - 3) * S, (200 - 3) * S, (FACE + 6) * S, (FACE + 6) * S);
            g.globalAlpha = 1;
          }
          fade(g, next, (t - ZOOM1 - 0.15) / 0.3);
          fade(g, who, (t - ZOOM1 - 0.3) / 0.3);
        }
      },
    };
  };
}

export const opening: StoryDef = {
  id: "opening",
  make: (ctx) => (ctx.v.proof.total < FEW ? queue(ctx.v.proof) : map(ctx.v.proof))(ctx),
};
