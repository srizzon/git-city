import { TOP, CREAM, LIME, PX, TEXT_EDGE, W, clamp, cutTo, fitSize, fmt, label, outBack, place, textEl, tr, wpx, type El, type G } from "../core";
import { ambient } from "../scene";
import { hit as hitCue, pops, riser, text, ticks } from "../sound";
import type { StoryDef } from "../story";
import type { View } from "../view";
import { remoteFace } from "./helpers-c";

// #12 Hit (approved 2026-12-03 as Badges): a repo born this year that took off (50+ stars), right
// after the #1 repo card. shields.io-style badges stack up (the first star with its face, days to
// 1,000, forks), then the stars count up as "6,014 STARS" over one plain line and land with a punch.

// ── Shared ─────────────────────────────────────────────────────────────────────────────────────

const MAXW = W - 2 * TEXT_EDGE;
const DARK = "#1e1e24", GREYBG = "#3a3a42";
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
const scaled = (g: G, cx: number, cy: number, k: number, fn: () => void) => {
  const S = PX.S;
  g.save();
  g.translate(cx * S, cy * S);
  g.scale(k, k);
  g.translate(-cx * S, -cy * S);
  fn();
  g.restore();
};
/** The first stargazer's face: the API's URL, else GitHub's by-login avatar. */
const avatar = (f: { login: string; avatar: string | null }) => f.avatar ?? `https://avatars.githubusercontent.com/${encodeURIComponent(f.login)}?s=96`;

/** The words, true for every repo that gets here. */
function copy(v: View) {
  const h = v.x!.hit!;
  return {
    h,
    head: tr("Then people showed up.", "Aí a galera chegou."),
    first: h.firstStar ? tr(`@${cutTo(h.firstStar.login, 12, 110)} was the first.`, `@${cutTo(h.firstStar.login, 12, 110)} deu a primeira.`) : null,
    k1: h.k1Days != null ? tr(`1,000 in ${h.k1Days} day${h.k1Days === 1 ? "" : "s"}.`, `1.000 em ${h.k1Days} dia${h.k1Days === 1 ? "" : "s"}.`) : null,
    forks: h.forks >= 5 ? tr(`Your code lives in ${fmt(h.forks)} accounts.`, `Seu código mora em ${fmt(h.forks)} contas.`) : null,
  };
}
/** The reveal in two levels (COPY.md rule 4): the counting stars with their noun on one line
 * ("6,014 STARS"), one plain line under it. The number stays right-aligned to the noun as it counts. */
function reveal(c: ReturnType<typeof copy>, top: number) {
  const noun = textEl(c.h.stars === 1 ? tr("star", "estrela") : tr("stars", "estrelas"), 24, 0, LIME, { font: "bold" });
  const nounW = wpx(noun);
  const NS = Math.min(104, Math.floor(fitSize(fmt(c.h.stars), MAXW - nounW - 12) / 8) * 8);
  const numW = wpx(textEl(fmt(c.h.stars), NS, 0, CREAM, { font: "hero" }));
  const numRight = W / 2 - (numW + 12 + nounW) / 2 + numW;
  const nums = new Map<number, El>();
  const num = (n: number) => {
    let e = nums.get(n);
    if (!e) {
      const raw = textEl(fmt(n), NS, 0, CREAM, { font: "hero" });
      nums.set(n, (e = place(raw, { left: numRight - wpx(raw), top })));
    }
    return e;
  };
  const numBottom = Math.max(...num(c.h.stars).px.map((p) => p.y + p.s)) / PX.S;
  const nounP = place(noun, { left: numRight + 12, bottom: numBottom });
  const unit = label(tr("on a repo born this year", "num repo que nasceu esse ano"), 12, CREAM, { top: numBottom + 20 });
  return { num, nounP, unit, cy: (top + numBottom) / 2 };
}
function drawReveal(g: G, r: ReturnType<typeof reveal>, n: number, t: number, T: number, LAND: number) {
  if (t < T) return;
  const pk = clamp((t - LAND) / 0.35);
  const el = r.num(n);
  g.globalAlpha = clamp((t - T) / 0.2);
  if (t >= LAND) scaled(g, W / 2, r.cy, 1 + 0.3 * (1 - outBack(pk)), () => el.real(g));
  else el.real(g);
  g.globalAlpha = 1;
  fade(g, r.nounP, (t - T - 0.2) / 0.3);
  fade(g, r.unit, (t - LAND - 0.1) / 0.3);
}
const countAt = (stars: number, t: number, T0: number, DUR: number) => Math.round(stars * (1 - Math.pow(1 - clamp((t - T0) / DUR), 3)));

// ── 1. Badges: shields.io badges stack up, the stars badge last and big ─────────────────────────

/** A two-part badge, centred on the stage: grey label, lime value. Height 20. */
function badge(labelText: string, value: string, top: number, faceUrl: string | null) {
  const l = textEl(labelText, 12, 0, CREAM), vEl = textEl(value, 12, 0, DARK);
  const FACE = faceUrl ? 14 : 0;
  const lw = wpx(l) + 12 + (FACE ? FACE + 6 : 0), vw = wpx(vEl) + 12;
  const x = Math.round((W - lw - vw) / 2);
  place(l, { left: x + 6 + (FACE ? FACE + 6 : 0), top: top + 4 });
  place(vEl, { left: x + lw + 6, top: top + 4 });
  const face = faceUrl ? remoteFace(faceUrl) : null;
  return {
    draw(g: G, a: number) {
      if (a <= 0) return;
      const k = clamp(a);
      g.globalAlpha = k;
      scaled(g, W / 2, top + 10, 0.6 + 0.4 * outBack(k), () => {
        rect(g, x, top, lw, 20, GREYBG);
        rect(g, x + lw, top, vw, 20, LIME);
        if (face) face(g, x + 4, top + 3, FACE);
        l.real(g);
        vEl.real(g);
      });
      g.globalAlpha = 1;
    },
  };
}

export const hit: StoryDef = {
  id: "hit",
  when: (v) => !!v.x?.hit,
  make({ v }) {
    const c = copy(v);
    const h = c.h;
    // Badges: first star, 1k, forks. Values are cut to fit the stage.
    const rows: { l: string; v: string; face: string | null }[] = [];
    if (h.firstStar) rows.push({ l: tr("first star", "1ª estrela"), v: cutTo(`@${h.firstStar.login}`, 12, 150), face: avatar(h.firstStar) });
    if (h.k1Days != null) rows.push({ l: tr("1k stars", "1k estrelas"), v: tr(`${h.k1Days} day${h.k1Days === 1 ? "" : "s"}`, `${h.k1Days} dia${h.k1Days === 1 ? "" : "s"}`), face: null });
    if (h.forks >= 5) rows.push({ l: "forks", v: fmt(h.forks), face: null });
    const head = label(c.head, 16, CREAM, { top: 0 });
    const headH = 16, BH = 20, BG = 14;
    const badgesH = rows.length ? rows.length * BH + (rows.length - 1) * BG : 0;
    const top = TOP; // the page's first line, under the header (core TOP)
    place(head, { cx: W / 2, top });
    const bTop = top + headH + 32;
    const bs = rows.map((r, i) => badge(r.l, r.v, bTop + i * (BH + BG), r.face));
    const r = reveal(c, bTop + badgesH + (rows.length ? 40 : 0));
    const amb = ambient(121);
    const B0 = 0.5, BSTEP = 0.45;
    const T = B0 + rows.length * BSTEP + 0.2, DUR = 1.2, LAND = T + DUR;
    return {
      end: LAND + 0.6,
      // Each badge pops, the stars twinkle up while they count, the total lands with a punch.
      cues: [text(0.1, 2), ...pops(bs.map((_, i) => B0 + i * BSTEP), 0.7, 1), { at: T, sfx: "stars", gain: 0.6 }, ...ticks(T, LAND, (t) => countAt(h.stars, t, T, DUR), 0.35), riser(LAND, DUR, 0.6), hitCue(LAND, "punch"), text(LAND + 0.1, 4, 0.6)],
      draw(g, t) {
        amb(g, t, -8);
        fade(g, head, (t - 0.1) / 0.3);
        bs.forEach((b, i) => b.draw(g, (t - B0 - i * BSTEP) / 0.3));
        drawReveal(g, r, countAt(h.stars, t, T, DUR), t, T, LAND);
      },
    };
  },
};
