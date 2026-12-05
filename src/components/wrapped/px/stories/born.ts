import { TOP, BORDER, CREAM, LIME, LV, PX, TEXT_EDGE, W, clamp, easeIO, label, outBack, tr, type El, type G } from "../core";
import { ambient } from "../scene";
import type { StoryDef } from "../story";
import type { View } from "../view";
import { FH, FW, builtScene, drawFolder } from "./built-hook";
import { fitLines } from "./helpers-c";
import { hit, riser, text } from "../sound";
import type { Cue } from "../../music";

// #8 Born answers the #7 hook ("Finished? Let's check.", approved 2026-12-02 as Graveyard). It picks
// up #7's last frame: the words go, the same folders stay, the ones still getting pushes (alive = a
// push in the last 60 days) light up, and each abandoned one sinks and a tombstone rises in its place.

const MAXW = W - 2 * TEXT_EDGE;
const fade = (g: G, el: El, a: number) => {
  if (a <= 0) return;
  g.globalAlpha = Math.min(1, a);
  el.real(g);
  g.globalAlpha = 1;
};
const rect = (g: G, x: number, y: number, w: number, h: number, c: string) => {
  const S = PX.S;
  g.fillStyle = c;
  g.fillRect(x * S, y * S, w * S, h * S);
};
/** Runs `fn` scaled by `k` around (cx, cy), in stage units. */
const scaled = (g: G, cx: number, cy: number, k: number, fn: () => void) => {
  const S = PX.S;
  g.save();
  g.translate(cx * S, cy * S);
  g.scale(k, k);
  g.translate(-cx * S, -cy * S);
  fn();
  g.restore();
};

const LIT_FILL = LV[2], LIT_EDGE = LIME;

/** The numbers and the joke, true for every split. */
function copy(v: View) {
  const born = v.x?.born ?? [];
  const n = born.length, alive = born.filter((r) => r.alive).length;
  // Each joke is two spoken pieces, one per line, so a quote or a command never breaks in half.
  const joke: [string, string] =
    alive === 0
      ? [tr('git commit -m "wip"', 'git commit -m "wip"'), tr("Forever.", "Pra sempre.")]
      : alive === n
        ? [tr("No abandoned repos?", "Nenhum abandonado?"), tr("Suspicious.", "Suspeito.")]
        : [tr("The rest:", "O resto:"), tr('"I\'ll get back to it."', '"depois eu volto."')];
  return {
    n,
    alive,
    big: tr(`${alive} of ${n}`, `${alive} de ${n}`),
    unit: tr("still alive", alive === 1 ? "ainda vivo" : "ainda vivos"),
    joke,
  };
}

/** The joke's two lines at one size that fits both. */
function jokeLines(j: [string, string]) {
  const size = Math.min(...j.map((l) => fitLines(l, MAXW, [[16, 1], [12, 1]]).size));
  return { lines: j, size, h: 2 * size + 10 };
}

/** The hook's words leaving, as #7 left them. */
function hookOut(g: G, s: ReturnType<typeof builtScene>, t: number) {
  const a = 1 - t / 0.35;
  s.heads.forEach((e) => fade(g, e, a));
  s.subs.forEach((e) => fade(g, e, a));
}

/** Big number and unit above the folders, the joke under them; the folders slide so the group is centred. */
function revealLayout(v: View, s: ReturnType<typeof builtScene>) {
  const c = copy(v);
  const bl = fitLines(c.big, MAXW, [[48, 1], [40, 1], [32, 1]], "bold");
  const jl = jokeLines(c.joke);
  const jokeH = jl.h;
  const topH = bl.size + 12 + 16;
  const groupH = topH + 32 + s.blockH + 40 + jokeH;
  const top = TOP; // the page's first line, under the header (core TOP)
  const foldTop = top + topH + 32;
  const dyF = s.items.length ? foldTop - s.items[0].y : 0;
  const big = label(bl.lines[0], bl.size, LIME, { top, font: "bold" });
  const unit = label(c.unit, 16, CREAM, { top: top + bl.size + 12 });
  const jokeTop = foldTop + s.blockH + 40;
  const joke = jl.lines.map((l, i) => label(l, jl.size, CREAM, { top: jokeTop + i * (jl.size + 10) }));
  return { c, big, unit, joke, dyF, bigCy: top + bl.size / 2 };
}

/** The number's punch: an outBack this long, first at full size 5/12 of the way in. */
const SLAM = 0.35, SLAM_LAND = SLAM * (5 / 12);
/** The number lands with a punch. */
function slam(g: G, big: El, cy: number, t: number) {
  if (t <= 0) return;
  const k = clamp(t / SLAM);
  scaled(g, W / 2, cy, 1 + 0.3 * (1 - outBack(k)), () => fade(g, big, t / 0.12));
}

function tomb(g: G, x: number, y: number, h: number) {
  // A 22-wide stone with a stepped top and a cross, rising from the slot's floor by `h` (0..1).
  const TW = 22, TH = FH;
  const bx = x + (FW - TW) / 2, floor = y + FH;
  const vis = Math.round(TH * h);
  if (vis <= 0) return;
  g.save();
  g.beginPath();
  g.rect(bx * PX.S, (floor - vis) * PX.S, TW * PX.S, vis * PX.S);
  g.clip();
  const ty = floor - TH;
  rect(g, bx + 4, ty, TW - 8, 2, "#4a4a54");
  rect(g, bx + 2, ty + 2, TW - 4, 2, "#4a4a54");
  rect(g, bx, ty + 4, TW, TH - 4, "#4a4a54");
  rect(g, bx + TW / 2 - 1, ty + 7, 2, 11, BORDER);
  rect(g, bx + TW / 2 - 4, ty + 10, 8, 2, BORDER);
  g.restore();
  rect(g, x - 2, floor, FW + 4, 2, BORDER);
}

export const born: StoryDef = {
  id: "born",
  when: (v) => (v.x?.born.length ?? 0) >= 2,
  continues: true,
  make({ v }) {
    const s = builtScene(v);
    const r = revealLayout(v, s);
    const born = v.x?.born ?? [];
    const L0 = 0.6, STEP = 0.14, UNIT = 0.25, JOKE = 0.9;
    const R0 = L0 + s.items.length * STEP + 0.3;
    // Each folder in turn: a live one lights with a pop walking up the scale, a dead one sinks.
    const verdicts: Cue[] = s.items.slice(0, 10).map((_, i) =>
      born[i]?.alive ? { at: L0 + i * STEP, sfx: "pop", note: i, gain: 0.6 } : { at: L0 + i * STEP, sfx: "down", note: 1, gain: 0.45 },
    );
    const amb = ambient(73);
    return {
      end: R0 + 1.4,
      // The folders' verdicts one by one, the count slamming in, then the unit and the joke.
      cues: [
        ...verdicts,
        riser(R0 + SLAM_LAND, R0 + SLAM_LAND - L0, 0.5),
        hit(R0 + SLAM_LAND, "slam"),
        text(R0 + UNIT, 3, 0.6),
        text(R0 + JOKE, 4, 0.6),
      ],
      draw(g, t) {
        amb(g, t, -8);
        hookOut(g, s, t);
        const dy = r.dyF * easeIO(clamp(t / 0.5));
        s.items.forEach((f, i) => {
          const at = L0 + i * STEP;
          const x = f.x, y = f.y + dy;
          if (born[i]?.alive) {
            const k = clamp((t - at) / 0.3);
            if (k <= 0) return drawFolder(g, x, y);
            scaled(g, x + FW / 2, y + FH / 2, 1 + 0.35 * (1 - outBack(k)), () => drawFolder(g, x, y, LIT_FILL, LIT_EDGE));
            return;
          }
          // Sinks: the folder slides down out of its slot (clipped at the floor), then the stone rises.
          const sink = clamp((t - at) / 0.3);
          if (sink < 1) {
            g.save();
            g.beginPath();
            g.rect((x - 2) * PX.S, (y - 2) * PX.S, (FW + 4) * PX.S, (FH + 2) * PX.S);
            g.clip();
            drawFolder(g, x, y + FH * easeIO(sink));
            g.restore();
          }
          tomb(g, x, y, outBack(clamp((t - at - 0.3) / 0.3)));
        });
        slam(g, r.big, r.bigCy, t - R0);
        fade(g, r.unit, (t - R0 - UNIT) / 0.3);
        r.joke.forEach((e) => fade(g, e, (t - R0 - JOKE) / 0.3));
      },
    };
  },
};
