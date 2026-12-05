import { BORDER, CREAM, LIME, fitSize, wpx, PX, TEXT_EDGE, BLEED, H, W, clamp, fmt, label, outBack, place, rnd, setSeed, textEl, tr, type El, type G } from "../core";
import type { StoryDef } from "../story";
import type { View } from "../view";
import { faceSrc } from "./helpers-a";
import { fitLines, remoteFace } from "./helpers-c";
import { drawTower, makeTower, skyline, stars } from "../scene";
import { chime, clear, hit, pops, tease, text } from "../sound";

// #29 People: the crew, the devs who reviewed or merged the dev's PRs this year. One scene on the
// #27 street: hook words ("Your PRs didn't merge themselves." / "We took names.") swap to the
// reveal ("9 DEVS" / "reviewed your code") while each one's building lights up around the dev's,
// #1 next door with the MVP tag.

type Crew = NonNullable<NonNullable<View["x"]>["crew"]>;
const crewOf = (v: View): Crew | null => v.x?.crew ?? null;
const has = (v: View) => (crewOf(v)?.n ?? 0) > 0;

const MAXW = W - 2 * TEXT_EDGE;
const INK = "#0b0b10";
const rect = (g: G, x: number, y: number, w: number, h: number, c: string, a = 1) => {
  if (w <= 0 || h <= 0 || a <= 0) return;
  const S = PX.S;
  g.globalAlpha = Math.min(1, a);
  g.fillStyle = c;
  g.fillRect(Math.round(x * S), Math.round(y * S), Math.round(w * S), Math.round(h * S));
  g.globalAlpha = 1;
};
const fade = (g: G, el: El, a: number) => {
  if (a <= 0) return;
  g.globalAlpha = Math.min(1, a);
  el.real(g);
  g.globalAlpha = 1;
};
type Draw = (g: G, x: number, y: number, s: number) => void;
function framed(g: G, draw: Draw, x: number, y: number, s: number, c: string, a = 1, b = 2) {
  if (a <= 0) return;
  rect(g, x - b, y - b, s + 2 * b, s + 2 * b, c, a);
  g.globalAlpha = a;
  draw(g, x, y, s);
  g.globalAlpha = 1;
}
const own = (img: HTMLImageElement): Draw => {
  const src = faceSrc(img);
  return (g, x, y, s) => g.drawImage(src, x * PX.S, y * PX.S, s * PX.S, s * PX.S);
};

// ─── Words ────────────────────────────────────────────────────

// The hook's lines from HOOK0 (one every HOOK_STEP), its sub at HOOK_SUB; after the swap the count
// pops in at NUM_IN over NUM_D, the noun NOUN_D after it, the plain line UNIT_D after it.
const HOOK0 = 0.1, HOOK_STEP = 0.15, HOOK_SUB = 0.8, NUM_IN = 0.3, NUM_D = 0.35, NOUN_D = 0.2, UNIT_D = 0.45;
// outBack (core.ts) first reaches its end value 5/12 of the way in.
const OVER = 5 / 12;

function words(n: number) {
  const f = fitLines(tr("Your PRs didn't merge themselves.", "Seus PRs não se aprovaram sozinhos."), MAXW, [[24, 2], [20, 3]], "bold");
  const hook = f.lines.map((l, i) => label(l, f.size, LIME, { top: 96 + i * (f.size + 8), font: "bold" }));
  const sub = label(tr("We took names.", "A gente anotou os nomes."), 12, CREAM, { top: hook[hook.length - 1].bottom + 14 });
  // Two levels only. Hero: the number with its noun on one line ("9 DEVS"), so it reads as a
  // count, not as the start of a sentence. Under it, one plain line saying what they did.
  const noun = textEl(n === 1 ? "dev" : "devs", 24, 0, LIME, { font: "bold" });
  const nounW = wpx(noun);
  const size = Math.min(104, Math.floor(fitSize(fmt(n), MAXW - nounW - 12) / 8) * 8);
  const numRaw = textEl(fmt(n), size, 0, CREAM, { font: "hero" });
  const total = wpx(numRaw) + 12 + nounW;
  const num = place(numRaw, { left: W / 2 - total / 2, top: 120 });
  const numBottom = Math.max(...num.px.map((p) => p.y + p.s)) / PX.S;
  const nounP = place(noun, { left: W / 2 - total / 2 + wpx(num) + 12, bottom: numBottom });
  const unit = label(n === 1 ? tr("reviewed your code", "revisou seu código") : tr("reviewed your code", "revisaram seu código"), 12, CREAM, { top: numBottom + 20 });
  return (g: G, t: number, swap: number) => {
    const o = 1 - clamp((t - swap) / 0.3);
    hook.forEach((e, i) => fade(g, e, Math.min(o, clamp((t - HOOK0 - i * HOOK_STEP) / 0.3))));
    fade(g, sub, Math.min(o, clamp((t - HOOK_SUB) / 0.3)));
    const at = swap + NUM_IN;
    const k = clamp((t - at) / NUM_D);
    if (k > 0) {
      const S = PX.S, s = 0.6 + 0.4 * outBack(k), cy = num.box.y + num.box.h / 2;
      g.save();
      g.translate((W / 2) * S, cy);
      g.scale(s, s);
      g.translate((-W / 2) * S, -cy);
      fade(g, num, k * 2);
      g.restore();
    }
    fade(g, nounP, clamp((t - at - NOUN_D) / 0.25));
    fade(g, unit, clamp((t - at - UNIT_D) / 0.3));
  };
}

/** Up to `max` people; the last cell is "+N" when there are more. */
function members(c: Crew, max: number) {
  const shown = c.people.slice(0, c.n > max ? max - 1 : max).map((p) => ({ p, face: remoteFace(p.avatarUrl) }));
  return { shown, more: c.n - shown.length, cells: shown.length + (c.n > shown.length ? 1 : 0) };
}
/** The MVP chip over a face; only when #1 shared 2+ PRs. */
const mvpOf = (c: Crew) => c.n >= 2 && (c.people[0]?.n ?? 0) >= 2;
function chip(cx: number, top: number) {
  const el = place(textEl("MVP", 8, 0, INK, { font: "bold" }), { cx, top: top + 3 });
  return (g: G, a: number) => {
    rect(g, cx - 14, top, 28, 13, LIME, a);
    fade(g, el, a);
  };
}

const SWAP = 2.4;

// ─── Rooftops: the dev's tower in the middle; each crew member's building lights up around it ───

export const crew: StoryDef = {
  id: "crew",
  when: has,
  make({ v, img }) {
    const c = crewOf(v)!;
    const Wd = words(c.n);
    const M = members(c, 8);
    // Same street as #27 (outside.ts): stars, the far skyline, the dev's 56-wide lime tower, the
    // others lighting lime at 60%, faces in dark frames.
    const sky = stars(31, 330);
    const far = skyline(9, [], { minH: 90, maxH: 200 });
    const GR = 500; // above the share/next buttons (y 544+)
    const me = makeTower(W / 2 - 28, 56, 150, 3);
    // Four lots each side; nearest first, #1 right next door.
    const TW = 32, GAP = 6;
    const lots: number[] = [];
    for (let i = 0; i < 4; i++) lots.push(W / 2 + 28 + GAP + i * (TW + GAP), W / 2 - 28 - GAP - TW - i * (TW + GAP));
    setSeed(77);
    const towers = lots.map((x, i) => makeTower(x, TW, i === 0 ? 160 : 90 + Math.floor(rnd() * 70), 50 + i));
    const FS = Math.min(24, TW - 10);
    const at = (i: number) => SWAP + 0.5 + i * Math.min(0.28, 1.8 / Math.max(1, M.cells));
    const mvp = mvpOf(c) ? chip(towers[0].x + TW / 2, GR - towers[0].h - FS - 30) : null;
    const meFace = own(img);
    // The MVP chip shows MVP_D after #1's building lights.
    const MVP_D = 0.3;
    const more = M.more > 0 ? place(textEl(`+${fmt(M.more)}`, 8, 0, CREAM, { font: "bold" }), { cx: lots[M.cells - 1] + TW / 2, cy: GR - towers[M.cells - 1].h - 14 }) : null;
    return {
      end: at(Math.max(0, M.cells - 1)) + 1.6,
      // A tease under the hook, the count lands with a punch, a pop as each building lights up, a
      // chime when the MVP chip lands.
      cues: clear([
        tease(),
        text(HOOK0),
        text(HOOK_SUB, 4, 0.6),
        hit(SWAP + NUM_IN + NUM_D * OVER, "punch"),
        text(SWAP + NUM_IN + UNIT_D, 4, 0.6),
        ...pops(Array.from({ length: M.cells }, (_, i) => at(i)), 0.55, 2),
        ...(mvp ? [chime(at(0) + MVP_D, 4, 0.6)] : []),
      ]),
      draw(g, t) {
        sky(g, t);
        for (const f of far) drawTower(g, f, GR, t, { lit: 0.4, on: "#2a2a22", body: "#111115" });
        rect(g, 0, GR, W, H + BLEED - GR, "#121216");
        rect(g, 0, GR, W, 2, BORDER);
        drawTower(g, me, GR, t, { lit: 1, blink: false, on: LIME });
        framed(g, meFace, me.x + me.w / 2 - 14, GR - me.h - 34, 28, LIME, clamp((t - 0.3) / 0.3));
        towers.forEach((tw, i) => {
          const k = i < M.cells ? clamp((t - at(i)) / 0.4) : 0;
          drawTower(g, tw, GR, t, { lit: 0.6 * k, blink: false, on: LIME });
          const a = clamp((t - at(i)) / 0.25);
          if (i < M.shown.length) framed(g, M.shown[i].face, tw.x + tw.w / 2 - FS / 2, GR - tw.h - FS - 6, FS, i === 0 && mvp ? LIME : INK, a, i === 0 && mvp ? 2 : 1);
          else if (i < M.cells && more) fade(g, more, a);
        });
        if (mvp) mvp(g, clamp((t - at(0) - MVP_D) / 0.25));
        Wd(g, t, SWAP);
      },
    };
  },
};
