import { TOP, CREAM, LIME, PX, TEXT_EDGE, BLEED, H, W, clamp, fitSize, fmt, label, outBack, outCubic, place, rnd, setSeed, textEl, tr, wpx, type El, type G } from "../core";
import type { StoryDef } from "../story";
import type { View } from "../view";
import { fitLines, remoteFace } from "./helpers-c";
import { chime, hit, pops, riser, tease, text } from "../sound";

// #22 + #23 in one scene: someone keeps knocking on the dev's front door ("Your building got
// visitors this year." / "We kept the guest list."), it opens and the visitors' faces fly out.
// The reveal says three things: the count with its noun ("12 DEVS"), one plain line, the faces; the biggest fan (came back 2+
// days) is the face in the lime frame.

const MAXW = W - 2 * TEXT_EDGE;
const BODY = "#101015";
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
const disc = (g: G, cx: number, cy: number, r: number, c: string, a = 1) => {
  for (let dy = -r; dy < r; dy += 2) {
    const half = Math.round(Math.sqrt(Math.max(0, r * r - (dy + 1) * (dy + 1))) / 2) * 2;
    rect(g, cx - half, cy + dy, half * 2, 2, c, a);
  }
};
/** Light in pixel bands: concentric discs, brighter towards the source. */
const pool = (g: G, cx: number, cy: number, r: number, c: string, a: number) => {
  for (let k = 0; k < 8; k++) disc(g, cx, cy, Math.round((r * (8 - k)) / 8 / 2) * 2, c, a);
};

type Face = { login: string; avatarUrl: string; days: number };
const visitorsOf = (v: View) => v.x?.game?.visitors ?? { n: 0, faces: [] as Face[] };
const has = (v: View) => visitorsOf(v).n > 0;
const hasFan = (v: View) => (visitorsOf(v).faces[0]?.days ?? 0) >= 2;

// ─── Words ────────────────────────────────────────────────────

function hookText() {
  const f = fitLines(tr("Your building got visitors this year.", "Seu prédio recebeu visitas esse ano."), MAXW, [[24, 3], [20, 3]], "bold");
  const h = f.lines.map((l, i) => label(l, f.size, LIME, { top: TOP + i * (f.size + 8), font: "bold" }));
  const sub = label(tr("We kept the guest list.", "A gente anotou quem entrou."), 12, CREAM, { top: h[h.length - 1].bottom + 14 });
  return { h, sub };
}
/** Two levels (COPY.md rule 4): the count with its noun on one line ("12 DEVS"), one plain line under it. */
function revealText(v: View) {
  const n = visitorsOf(v).n;
  const noun = textEl(n === 1 ? "dev" : "devs", 24, 0, LIME, { font: "bold" });
  const nounW = wpx(noun);
  const size = Math.min(104, Math.floor(fitSize(fmt(n), MAXW - nounW - 12) / 8) * 8);
  const numRaw = textEl(fmt(n), size, 0, CREAM, { font: "hero" });
  const total = wpx(numRaw) + 12 + nounW;
  const num = place(numRaw, { left: W / 2 - total / 2, top: 120 });
  const numBottom = Math.max(...num.px.map((p) => p.y + p.s)) / PX.S;
  const w = place(noun, { left: W / 2 - total / 2 + wpx(num) + 12, bottom: numBottom });
  const unit = label(n === 1 ? tr("visited your building", "visitou seu prédio") : tr("visited your building", "visitaram seu prédio"), 12, CREAM, { top: numBottom + 20 });
  return { w, num, unit };
}
// The hook's lines from HOOK0 (one every HOOK_STEP), its sub at HOOK_SUB; after the swap the count
// pops in at NUM_IN over NUM_D, the noun NOUN_D after it, the plain line UNIT_D after it.
const HOOK0 = 0.1, HOOK_STEP = 0.15, HOOK_SUB = 0.8, NUM_IN = 0.3, NUM_D = 0.35, NOUN_D = 0.2, UNIT_D = 0.45;
// outBack (core.ts) first reaches its end value 5/12 of the way in.
const OVER = 5 / 12;

/** The hook's words, then at `swap` the reveal's words take their place. */
function words(v: View) {
  const H = hookText(), R = revealText(v);
  return (g: G, t: number, swap: number) => {
    const o = 1 - clamp((t - swap) / 0.3);
    H.h.forEach((e, i) => fade(g, e, Math.min(o, clamp((t - HOOK0 - i * HOOK_STEP) / 0.3))));
    fade(g, H.sub, Math.min(o, clamp((t - HOOK_SUB) / 0.3)));
    const at = swap + NUM_IN;
    const k = clamp((t - at) / NUM_D);
    if (k > 0) {
      const S = PX.S, s = 0.6 + 0.4 * outBack(k), cy = (R.num.box.y + R.num.box.h / 2) / S;
      g.save();
      g.translate((W / 2) * S, cy * S);
      g.scale(s, s);
      g.translate((-W / 2) * S, -cy * S);
      fade(g, R.num, k * 2);
      g.restore();
    }
    fade(g, R.w, clamp((t - at - NOUN_D) / 0.25));
    fade(g, R.unit, clamp((t - at - UNIT_D) / 0.3));
  };
}

/** The faces shown, at most `max`; the last cell is "+N" when there are more. */
function faceSet(v: View, max: number) {
  const V = visitorsOf(v);
  const shown = V.faces.slice(0, V.n > max ? max - 1 : max);
  const more = V.n - shown.length;
  return { shown: shown.map((f) => ({ f, draw: remoteFace(f.avatarUrl) })), more, cells: shown.length + (more > 0 ? 1 : 0) };
}
type FaceSet = ReturnType<typeof faceSet>;
/** One face; the fan (first, 2+ days) in a lime frame with its tag above. */
function drawFace(g: G, fs: FaceSet, i: number, x: number, y: number, s: number, a: number, fan: boolean, tag: El | null) {
  if (a <= 0) return;
  if (i === 0 && fan) rect(g, x - 3, y - 3, s + 6, s + 6, LIME, a);
  else rect(g, x - 1, y - 1, s + 2, s + 2, "#0b0b10", a);
  g.globalAlpha = a;
  fs.shown[i].draw(g, x, y, s);
  g.globalAlpha = 1;
  if (i === 0 && fan && tag) {
    const tw = wpx(tag) + 8;
    rect(g, x + s / 2 - tw / 2, y - 18, tw, 12, LIME, a);
    fade(g, tag, a);
  }
}
const fanTag = (cx: number, y: number) => place(textEl(tr("#1 FAN", "FÃ #1"), 8, 0, BODY), { cx, top: y - 16 });
function moreCell(more: number, x: number, y: number, s: number) {
  const el = place(textEl(`+${fmt(more)}`, s >= 40 ? 12 : 8, 0, CREAM, { font: "bold" }), { cx: x + s / 2, cy: y + s / 2 });
  return (g: G, a: number) => {
    rect(g, x, y, s, s, "#1e1e26", a);
    fade(g, el, a);
  };
}

// ─── The scene ────────────────────────────────────────────────

const DOOR_SWAP = 2.6;
const door: StoryDef = {
  id: "visitors",
  when: has,
  make({ v }) {
    const W1 = words(v);
    const fan = hasFan(v);
    const fs = faceSet(v, 14);
    // One or two rows of faces above the door.
    const S0 = fs.cells <= 4 ? 44 : 32, G0 = 8;
    const perRow = Math.min(7, Math.ceil(fs.cells / (fs.cells > 7 ? 2 : 1)));
    const pos = Array.from({ length: fs.cells }, (_, i) => {
      const r = Math.floor(i / perRow), inRow = Math.min(perRow, fs.cells - r * perRow);
      const rowW = inRow * S0 + (inRow - 1) * G0;
      return { x: W / 2 - rowW / 2 + (i % perRow) * (S0 + G0), y: 256 + r * (S0 + G0 + 6) };
    });
    const tag = fan ? fanTag(pos[0].x + S0 / 2, pos[0].y) : null;
    const more = fs.more > 0 ? moreCell(fs.more, pos[fs.cells - 1].x, pos[fs.cells - 1].y, S0) : null;
    const DX = W / 2 - 34, DY = 372, DW = 68, DH = 112;
    setSeed(4);
    const bricks = Array.from({ length: 60 }, () => ({ x: Math.floor(rnd() * 15) * 24, y: 300 + Math.floor(rnd() * 16) * 12, c: rnd() < 0.5 ? "#1a1a20" : "#16161b" }));
    const KNOCKS = [0.7, 0.85, 1.0, 1.6, 1.72, 1.84, 1.96, 2.08];
    const OPEN = DOOR_SWAP + 0.2;
    // Faces leave the doorway at FACE0, one every FACE_STEP, each flying for FLY.
    const FACE0 = OPEN + 0.3, FACE_STEP = 0.06, FLY = 0.4;
    const LAND = DOOR_SWAP + NUM_IN + NUM_D * OVER;
    return {
      end: OPEN + 0.6 + fs.cells * 0.06 + 1.2,
      // A tease under the hook, a low thud per knock, tension from the last knock into the count
      // landing as the door swings open, a pop per face flying out, a chime when the #1 fan lands.
      cues: [
        tease(),
        text(HOOK0),
        text(HOOK_SUB, 4, 0.6),
        ...KNOCKS.map((at) => ({ at, sfx: "knock" as const, gain: 0.8 })),
        riser(LAND, LAND - KNOCKS[KNOCKS.length - 1], 0.6),
        hit(LAND, "punch"),
        ...pops(fs.shown.map((_, i) => FACE0 + i * FACE_STEP), 0.5, 2),
        ...(fan ? [chime(FACE0 + FLY, 4, 0.6)] : []),
        text(DOOR_SWAP + NUM_IN + UNIT_D, 4, 0.6),
      ],
      draw(g, t) {
        // The building's front at night: wall, porch lamp, the door.
        rect(g, 0, 290, W, 350, "#141419");
        for (const b of bricks) rect(g, b.x + 1, b.y + 1, 22, 10, b.c);
        rect(g, 0, DY + DH, W, H + BLEED - DY - DH, "#1c1c22");
        rect(g, 0, DY + DH, W, 3, "#2a2a30");
        const open = outCubic(clamp((t - OPEN) / 0.5));
        pool(g, W / 2, DY - 20, 150, "#f2e2a8", 0.012 + 0.016 * open);
        rect(g, W / 2 - 6, DY - 30, 12, 6, "#3a3a44");
        rect(g, W / 2 - 4, DY - 24, 8, 4, "#f2e2a8");
        rect(g, DX - 6, DY - 6, DW + 12, DH + 6, "#2a2a34");
        rect(g, DX, DY, DW, DH, "#f2e2a8");
        // The door leaf shakes with each knock, then swings open.
        const shake = KNOCKS.some((k) => t > k && t < k + 0.06) ? (Math.floor(t * 60) % 2 ? 1 : -1) : 0;
        const lw = DW * (1 - open);
        if (lw > 1) {
          rect(g, DX + shake, DY, lw, DH, "#3a2a20");
          rect(g, DX + shake + 6, DY + 8, Math.max(0, lw - 12), DH / 2 - 14, "#46342a");
          rect(g, DX + shake + 6, DY + DH / 2 + 2, Math.max(0, lw - 12), DH / 2 - 14, "#46342a");
          if (lw > 14) rect(g, DX + shake + lw - 12, DY + DH / 2, 4, 4, LIME);
        }
        // Knock marks beside the door.
        for (const k of KNOCKS) {
          const a = 1 - clamp((t - k) / 0.25);
          if (t < k || a <= 0) continue;
          for (let i = 0; i < 3; i++) rect(g, DX + DW + 10, DY + 40 + (i - 1) * 8, 6, 2, CREAM, a);
        }
        rect(g, W / 2 - 40, DY + DH + 4, 80, 8, "#3a2e22");
        W1(g, t, DOOR_SWAP);
        // Out they come, each face flying from the doorway to its place.
        for (let i = 0; i < fs.cells; i++) {
          const k = clamp((t - FACE0 - i * FACE_STEP) / FLY);
          if (k <= 0) continue;
          const e = outBack(k), p = pos[i];
          const x = W / 2 - S0 / 2 + (p.x - W / 2 + S0 / 2) * e, y = DY + DH / 2 - S0 / 2 + (p.y - DY - DH / 2 + S0 / 2) * e;
          if (i < fs.shown.length) drawFace(g, fs, i, x, y, S0, clamp(k * 3), fan, k >= 1 ? tag : null);
          else more?.(g, clamp(k * 3));
        }
      },
    };
  },
};

export const visitors: StoryDef = door;
