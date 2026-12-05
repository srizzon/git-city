import { BORDER, CREAM, LIME, MUTED, PX, TEXT_EDGE, BLEED, H, W, clamp, fitSize, fmt, label, outBack, outCubic, place, textEl, tr, wpx, type El, type G } from "../core";
import type { StoryDef } from "../story";
import type { View } from "../view";
import { faceSrc } from "./helpers-a";
import { fitLines, remoteFace } from "./helpers-c";
import { drawTower, makeTower, skyline, stars } from "../scene";
import { chime, clear, hit, pops, riser, tease, text } from "../sound";

// #27 + #28 People: code that lives in other people's repos. #27 is one scene: hook words ("Not
// all your code stays home." / "Some of it moved out."), then they swap to the reveal (the count
// with its noun, one plain line) while lime packets fly from the dev's roof to the owners' buildings. #28 is the
// biggest of those repos, the dev's "fanciest address", with the dev walking to its door.

type Out = NonNullable<NonNullable<View["x"]>["outside"]>;
type Repo = Out["repos"][number];
const outOf = (v: View) => v.x?.outside ?? null;
const has = (v: View) => (outOf(v)?.n ?? 0) > 0;

const MAXW = W - 2 * TEXT_EDGE;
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
const popEl = (g: G, el: El, k: number) => {
  if (k <= 0) return;
  const S = PX.S, s = 0.6 + 0.4 * outBack(k), cy = el.box.y + el.box.h / 2;
  g.save();
  g.translate((W / 2) * S, cy);
  g.scale(s, s);
  g.translate((-W / 2) * S, -cy);
  fade(g, el, k * 2);
  g.restore();
};
/** A face in a frame; `c` is the frame colour. */
function framed(g: G, draw: (g: G, x: number, y: number, s: number) => void, x: number, y: number, s: number, c: string, a = 1, b = 2) {
  if (a <= 0) return;
  rect(g, x - b, y - b, s + 2 * b, s + 2 * b, c, a);
  g.globalAlpha = a;
  draw(g, x, y, s);
  g.globalAlpha = 1;
}
const own = (img: HTMLImageElement) => {
  const src = faceSrc(img);
  return (g: G, x: number, y: number, s: number) => g.drawImage(src, x * PX.S, y * PX.S, s * PX.S, s * PX.S);
};

// ─── #27 words ────────────────────────────────────────────────

// The hook's lines from HOOK0 (one every HOOK_STEP), its sub at HOOK_SUB; after the swap the count
// pops in at NUM_IN over NUM_D, the noun NOUN_D after it, the plain line UNIT_D after it.
const HOOK0 = 0.1, HOOK_STEP = 0.15, HOOK_SUB = 0.8, NUM_IN = 0.3, NUM_D = 0.35, NOUN_D = 0.2, UNIT_D = 0.45;
// outBack (core.ts) first reaches its end value 5/12 of the way in.
const OVER = 5 / 12;

function words(n: number) {
  const f = fitLines(tr("Not all your code stays home.", "Nem todo código seu fica em casa."), MAXW, [[24, 2], [20, 3]], "bold");
  const hook = f.lines.map((l, i) => label(l, f.size, LIME, { top: 96 + i * (f.size + 8), font: "bold" }));
  const sub = label(tr("Some of it moved out.", "Parte dele se mudou."), 12, CREAM, { top: hook[hook.length - 1].bottom + 14 });
  // Two levels, like #29 (crew.ts): the count with its noun on one line ("2 REPOS"), then one
  // plain line under it.
  const noun = textEl(n === 1 ? "repo" : "repos", 24, 0, LIME, { font: "bold" });
  const nounW = wpx(noun);
  const size = Math.min(104, Math.floor(fitSize(fmt(n), MAXW - nounW - 12) / 8) * 8);
  const numRaw = textEl(fmt(n), size, 0, CREAM, { font: "hero" });
  const total = wpx(numRaw) + 12 + nounW;
  const num = place(numRaw, { left: W / 2 - total / 2, top: 120 });
  const numBottom = Math.max(...num.px.map((p) => p.y + p.s)) / PX.S;
  const nounP = place(noun, { left: W / 2 - total / 2 + wpx(num) + 12, bottom: numBottom });
  const unit = label(n === 1 ? tr("that isn't yours", "que não é seu") : tr("that aren't yours", "que não são seus"), 12, CREAM, { top: numBottom + 20 });
  return (g: G, t: number, swap: number) => {
    const o = 1 - clamp((t - swap) / 0.3);
    hook.forEach((e, i) => fade(g, e, Math.min(o, clamp((t - HOOK0 - i * HOOK_STEP) / 0.3))));
    fade(g, sub, Math.min(o, clamp((t - HOOK_SUB) / 0.3)));
    const at = swap + NUM_IN;
    popEl(g, num, clamp((t - at) / NUM_D));
    fade(g, nounP, clamp((t - at - NOUN_D) / 0.25));
    fade(g, unit, clamp((t - at - UNIT_D) / 0.3));
  };
}
/** The repos drawn: at most `max`, the last cell "+N" when there are more. */
function shownRepos(o: Out, max: number) {
  const shown = o.repos.slice(0, o.n > max ? max - 1 : max);
  return { shown: shown.map((r) => ({ r, face: remoteFace(r.ownerAvatar) })), more: o.n - shown.length };
}

const SWAP = 2.4;

// ─── #27 Street: lime packets leave the dev's roof and land on other people's buildings ───

export const outsideStreet: StoryDef = {
  id: "outside",
  when: has,
  make({ v, img }) {
    const o = outOf(v)!;
    const Wd = words(o.n);
    const sky = stars(31, 330);
    const far = skyline(9, [], { minH: 90, maxH: 200 });
    // Ground at 500: the share/next buttons take y 544-616, so nothing visual goes below 516.
    const GR = 500;
    const R = shownRepos(o, 6);
    const cells = R.shown.length + (R.more > 0 ? 1 : 0);
    const me = makeTower(20, 56, 150, 3);
    const x0 = 92, span = W - 12 - x0, gap = 6;
    const w = Math.min(52, Math.floor((span - gap * (cells - 1)) / cells));
    const xs = Array.from({ length: cells }, (_, i) => x0 + (span - (cells * w + (cells - 1) * gap)) / 2 + i * (w + gap));
    const maxS = Math.max(10, ...R.shown.map((s) => s.r.stars));
    const towers = xs.map((x, i) => {
      const st = R.shown[i]?.r.stars ?? 0;
      const h = i < R.shown.length ? Math.round(100 + 100 * (Math.log10(st + 10) / Math.log10(maxS + 10))) : 100;
      return makeTower(x, w, h, 50 + i);
    });
    const more = R.more > 0 ? place(textEl(`+${fmt(R.more)}`, 12, 0, CREAM, { font: "bold" }), { cx: xs[cells - 1] + w / 2, cy: GR - 100 / 2 }) : null;
    const meFace = own(img);
    const FS = Math.min(24, w - 10);
    const SEND = SWAP + 0.4, EACH = Math.min(0.35, 1.6 / cells), FLY = 0.55;
    const arrive = (i: number) => SEND + i * EACH + FLY;
    return {
      end: arrive(cells - 1) + 1.6,
      // A tease under the hook, the count lands with a punch, then a pop as each packet reaches its
      // building, walking up the scale.
      cues: clear([
        tease(),
        text(HOOK0),
        text(HOOK_SUB, 4, 0.6),
        hit(SWAP + NUM_IN + NUM_D * OVER, "punch"),
        text(SWAP + NUM_IN + UNIT_D, 4, 0.6),
        ...pops(xs.map((_, i) => arrive(i)), 0.55, 2),
      ]),
      draw(g, t) {
        sky(g, t);
        for (const f of far) drawTower(g, f, GR, t, { lit: 0.4, on: "#2a2a22", body: "#111115" });
        rect(g, 0, GR, W, H + BLEED - GR, "#121216");
        rect(g, 0, GR, W, 2, BORDER);
        drawTower(g, me, GR, t, { lit: 1, blink: false, on: LIME });
        framed(g, meFace, me.x + me.w / 2 - 14, GR - me.h - 34, 28, LIME, clamp((t - 0.3) / 0.3));
        towers.forEach((tw, i) => {
          const lit = clamp((t - arrive(i)) / 0.5);
          drawTower(g, tw, GR, t, { lit: lit * 0.6, blink: false, on: LIME });
          if (i < R.shown.length) framed(g, R.shown[i].face, tw.x + tw.w / 2 - FS / 2, GR - tw.h - FS - 6, FS, "#0b0b10", clamp((t - 0.5 - i * 0.08) / 0.3), 1);
          else if (more) fade(g, more, clamp((t - arrive(i)) / 0.3));
          // The packet: a short lime train on an arc from the dev's roof to this one.
          const k = clamp((t - SEND - i * EACH) / FLY);
          if (k > 0 && k < 1) {
            const sx = me.x + me.w / 2, sy = GR - me.h - 40, ex = tw.x + tw.w / 2, ey = GR - tw.h - FS - 10;
            for (let j = 0; j < 4; j++) {
              const kk = Math.max(0, k - j * 0.05);
              const px = sx + (ex - sx) * kk, py = sy + (ey - sy) * kk - Math.sin(kk * Math.PI) * 60;
              rect(g, px - 2, py - 2, 4, 4, LIME, 1 - j * 0.25);
            }
          }
        });
        Wd(g, t, SWAP);
      },
    };
  },
};

// ─── #28 The fanciest address: the biggest of those repos, the dev at its door ───

export const outsideTop: StoryDef = {
  id: "outside-top",
  continues: true,
  when: has,
  make({ v, img }) {
    const r: Repo = outOf(v)!.repos[0];
    const w = label(tr("Your code's fanciest address", "Seu endereço mais chique"), 12, LIME, { top: 96, font: "bold" });
    const f = fitLines(r.name, MAXW, [[40, 1], [32, 1], [24, 1], [16, 2]], "hero");
    const name = f.lines.map((l, i) => label(l, f.size, CREAM, { top: w.bottom + 14 + i * (f.size + 8), font: "hero" }));
    const unit = label(r.stars === 1 ? tr("1 star", "1 estrela") : tr(`${fmt(r.stars)} stars`, `${fmt(r.stars)} estrelas`), 12, MUTED, { top: name[name.length - 1].bottom + 12 });
    const GR = 500; // above the share/next buttons (y 544+)
    const TH = Math.round(Math.min(240, 140 + Math.log10(r.stars + 10) * 20));
    const tw = makeTower(W / 2 - 60, 120, TH, 77);
    const sky = stars(12, 330);
    const far = skyline(21, [[W / 2 - 70, W / 2 + 70]], { minH: 80, maxH: 190 });
    const owner = remoteFace(r.ownerAvatar);
    const meFace = own(img);
    const DOOR = { x: W / 2 - 12, w: 24, h: 34 };
    // The tower rises from RISE over RISE_D; the words at TITLE_AT, the name pops at NAME_AT over
    // NAME_D, the stars at UNIT_AT; the owner at OWNER_AT, the door at DOOR_AT; you walk from WALK for WALK_D.
    const RISE = 0.1, RISE_D = 0.8, TITLE_AT = 0.3, NAME_AT = 0.6, NAME_D = 0.35, UNIT_AT = 1.0;
    const OWNER_AT = 0.8, DOOR_AT = 0.9, WALK = 1.2, WALK_D = 0.9;
    const LAND = NAME_AT + NAME_D * OVER;
    return {
      end: 3.4,
      // The tower rising builds into the repo's name landing, the stars under it, and a chime when you
      // reach its door.
      cues: [text(TITLE_AT, 2, 0.8), riser(LAND, LAND - RISE, 0.6), hit(LAND, "slam"), text(UNIT_AT, 4, 0.6), chime(WALK + WALK_D, 4, 0.6)],
      draw(g, t) {
        sky(g, t);
        for (const o of far) drawTower(g, o, GR, t, { lit: 0.4, on: "#2a2a22", body: "#111115" });
        rect(g, 0, GR, W, H + BLEED - GR, "#121216");
        rect(g, 0, GR, W, 2, BORDER);
        const rise = outCubic(clamp((t - RISE) / RISE_D));
        drawTower(g, tw, GR + tw.h * (1 - rise), t, { lit: 1, blink: false, on: "#4a463a" });
        rect(g, 0, GR, W, H + BLEED - GR, "#121216");
        rect(g, 0, GR, W, 2, BORDER);
        framed(g, owner, W / 2 - 22, GR - TH * rise - 52, 44, CREAM, clamp((t - OWNER_AT) / 0.3));
        // Door, lit; the dev walks in from the left and stops at it.
        rect(g, DOOR.x, GR - DOOR.h, DOOR.w, DOOR.h, "#f2e2a8", clamp((t - DOOR_AT) / 0.3));
        const k = outCubic(clamp((t - WALK) / WALK_D));
        const fx = -30 + (DOOR.x + DOOR.w / 2 - 10 + 30) * k;
        framed(g, meFace, fx, GR - 24, 20, LIME, clamp((t - WALK) / 0.2));
        fade(g, w, clamp((t - TITLE_AT) / 0.3));
        name.forEach((e) => popEl(g, e, clamp((t - NAME_AT) / NAME_D)));
        fade(g, unit, clamp((t - UNIT_AT) / 0.3));
      },
    };
  },
};
