import { TOP, CREAM, LIME, LV, MONTH_NAMES, MUTED, PX, TEXT_EDGE, W, clamp, fmt, label, outBack, place, textEl, tr, wpx, type El, type G } from "../core";
import { ambient } from "../scene";
import type { StoryDef } from "../story";
import type { View } from "../view";
import { FH, FW, drawFolder } from "./built-hook";
import { fitLines } from "./helpers-c";
import { hit, pops, riser, tease, text, ticks } from "../sound";

// #9-#11 the top repos countdown (approved 2026-12-03 as Decode), the way Spotify counts down its
// top songs: a hook over a wall of folders, then one screen per rank (#3, #2, #1), every rank on the
// same card: a big folder, the rank, the name, the commits, the month it led. On each card the
// folder waits dark while the name scrambles like a hash and settles left to right, then it lights.

const MAXW = W - 2 * TEXT_EDGE;
const LIT_FILL = LV[2], LIT_EDGE = LIME;
const fade = (g: G, el: El, a: number) => {
  if (a <= 0) return;
  g.globalAlpha = Math.min(1, a);
  el.real(g);
  g.globalAlpha = 1;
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
/** A folder drawn `k` times its size with its top-left at (x, y). */
function bigFolder(g: G, x: number, y: number, k: number, lit: boolean) {
  const S = PX.S;
  g.save();
  g.translate(x * S, y * S);
  g.scale(k, k);
  g.translate(-x * S, -y * S);
  if (lit) drawFolder(g, x, y, LIT_FILL, LIT_EDGE);
  else drawFolder(g, x, y);
  g.restore();
}

/** A repo name as big as it fits: one line, else split at - _ . into two balanced lines, else cut. */
function bigName(name: string, sizes: number[], maxW = MAXW): { lines: string[]; size: number } {
  const w = (x: string, z: number) => wpx(textEl(x, z, 0, CREAM, { font: "bold" }));
  for (const z of sizes) if (w(name, z) <= maxW) return { lines: [name], size: z };
  for (const z of sizes) {
    let best: [string, string] | null = null;
    for (let i = 1; i < name.length - 1; i++) {
      if (!"-_.".includes(name[i])) continue;
      const a = name.slice(0, i + 1), b = name.slice(i + 1);
      if (w(a, z) <= maxW && w(b, z) <= maxW && (!best || Math.abs(a.length - b.length) < Math.abs(best[0].length - best[1].length))) best = [a, b];
    }
    if (best) return { lines: best, size: z };
  }
  const z = sizes[sizes.length - 1];
  let k = name.length;
  while (k > 1 && w(name.slice(0, k) + "..", z) > maxW) k--;
  return { lines: [name.slice(0, k) + ".."], size: z };
}

// ── Data and copy ───────────────────────────────────────────────────────────────────────────────

type Repo = { name: string; n: number; month: number | null; led: number };
function ranking(v: View): Repo[] {
  return v.repos.slice(0, 3).map((r) => {
    const l = v.x?.led.find((x) => x.name === r.name);
    return { name: r.name, n: r.n, month: l?.month ?? null, led: l?.led ?? 0 };
  });
}
const commits = (n: number) => `${fmt(n)} commit${n === 1 ? "" : "s"}`;
/** The fact under the commits (Spotify: "In April, this was your #1."), and a 2-word verdict. */
function facts(r: Repo, rank: number): string[] {
  const m = r.month == null ? "" : MONTH_NAMES[r.month];
  if (r.led >= 6) return [tr(`Your #1 for ${r.led} months.`, `Seu #1 por ${r.led} meses.`), tr("Serious relationship.", "Relacionamento sério.")];
  if (r.led >= 2) return [tr(`Your #1 for ${r.led} months.`, `Seu #1 por ${r.led} meses.`)];
  if (r.led === 1)
    return rank === 0
      ? [tr(`In ${m}, it ruled.`, `Em ${m}, ele mandou.`)]
      : [tr(`In ${m}, this was your #1.`, `Em ${m}, esse foi seu #1.`), tr("A one-month fling.", "Um caso de um mês.")];
  return [];
}
const rankLabel = (rank: number) => (rank === 0 ? tr("Your #1 repo", "Seu repo #1") : `#${rank + 1}`);

// ── The card ────────────────────────────────────────────────────────────────────────────────────

const BIG = 2;
/** One rank's card, centred: the folder at twice its size, the rank, the name, commits, facts. */
function card(v: View, rank: number) {
  const r = ranking(v)[rank];
  const nl = bigName(r.name, [32, 24, 20, 16]);
  const fs = facts(r, rank);
  const nameH = nl.lines.length * nl.size + (nl.lines.length - 1) * 8;
  const factH = fs.length ? 18 + fs.length * 12 + (fs.length - 1) * 10 : 0;
  const blockH = FH * BIG + 24 + 12 + 12 + nameH + 18 + 16 + factH;
  const top = TOP; // the page's first line, under the header (core TOP)
  const fx = W / 2 - (FW * BIG) / 2, fy = top;
  const head = label(rankLabel(rank), 12, MUTED, { top: top + FH * BIG + 24 });
  const nameTop = head.bottom + 12;
  const names = nl.lines.map((l, i) => label(l, nl.size, LIME, { top: nameTop + i * (nl.size + 8), font: "bold" }));
  const nTop = nameTop + nameH + 18;
  const n = label(commits(r.n), 16, CREAM, { top: nTop });
  const factEls = fs.map((f, i) => label(f, 12, MUTED, { top: nTop + 16 + 18 + i * 22 }));
  return { r, nl, fx, fy, head, names, nameTop, n, factEls };
}
type Card = ReturnType<typeof card>;

const cardEnd = (c: Card, T: number) => T + 1.3 + c.factEls.length * 0.3;
/** The folder's pop: an outBack this long, first back at full size 5/12 of the way in. */
const LIGHT = 0.35, LIGHT_LAND = LIGHT * (5 / 12);
/** After the folder lights: the commits, then the facts one by one. */
const N_IN = 0.3, FACT_IN = 0.7, FACT_STEP = 0.3;
/** The folder lights with a pop once it's on the card. */
function landed(g: G, c: Card, t: number, T: number) {
  const pop = clamp((t - T) / LIGHT);
  scaled(g, c.fx + (FW * BIG) / 2, c.fy + (FH * BIG) / 2, 1 + 0.25 * (1 - outBack(pop)), () => bigFolder(g, c.fx, c.fy, BIG, true));
}

// ── #9 the hook, with the wall ──────────────────────────────────────────────────────────────────

const COLS = 6, ROWS = 4, WG = 12;
/** The wall fills left to right in a row, row after row. */
const COL_STEP = 0.03, ROW_STEP = 0.08;
/** The hook's words over a wall of closed folders. */
function hookScene() {
  const hl = fitLines(tr("Your commits had favorites.", "Seus commits tiveram favoritos."), MAXW, [[24, 2], [20, 3], [16, 3]], "bold");
  const sl = fitLines(tr("Cue the countdown.", "Solta a contagem."), MAXW, [[16, 2], [12, 3]]);
  const headH = hl.lines.length * hl.size + (hl.lines.length - 1) * 8;
  const subH = sl.lines.length * sl.size + (sl.lines.length - 1) * 10;
  const wallW = COLS * FW + (COLS - 1) * WG, wallH = ROWS * FH + (ROWS - 1) * WG;
  const top = TOP; // the page's first line, under the header (core TOP)
  const heads = hl.lines.map((l, i) => label(l, hl.size, LIME, { top: top + i * (hl.size + 8), font: "bold" }));
  const subTop = top + headH + 16;
  const subs = sl.lines.map((l, i) => label(l, sl.size, CREAM, { top: subTop + i * (sl.size + 10) }));
  const wallTop = subTop + subH + 40, wallLeft = Math.round((W - wallW) / 2);
  const slots = Array.from({ length: COLS * ROWS }, (_, i) => ({ x: wallLeft + (i % COLS) * (FW + WG), y: wallTop + Math.floor(i / COLS) * (FH + WG) }));
  return { heads, subs, slots };
}

export const reposHook: StoryDef = {
  id: "repos-hook",
  when: (v) => v.repos.length >= 3,
  make() {
    const s = hookScene();
    const amb = ambient(91);
    const H0 = 0.15, B0 = 0.5, S0 = 1.6;
    return {
      end: S0 + 0.6,
      // A swell left hanging, the headline, a pop per row of folders filling the wall, then the call.
      cues: [tease(0.05, S0 + 0.6), text(H0, 2), ...pops(Array.from({ length: ROWS }, (_, r) => B0 + r * ROW_STEP), 0.5), text(S0, 4, 0.8)],
      draw(g, t) {
        amb(g, t, -8);
        s.heads.forEach((e) => fade(g, e, (t - H0) / 0.3));
        s.subs.forEach((e) => fade(g, e, (t - S0) / 0.3));
        // The wall fills row by row, then a few folders flicker, like covers on a shelf.
        s.slots.forEach((p, i) => {
          const d = clamp((t - B0 - (i % COLS) * COL_STEP - Math.floor(i / COLS) * ROW_STEP) / 0.3);
          if (d <= 0) return;
          const flick = t > 1.2 && Math.sin(i * 12.9898 + Math.floor(t * 6) * 78.233) > 0.93;
          g.globalAlpha = Math.min(1, d * 2) * 0.7;
          if (flick) drawFolder(g, p.x, p.y, LV[1], LV[2]);
          else drawFolder(g, p.x, p.y + (1 - outBack(d)) * -10);
          g.globalAlpha = 1;
        });
      },
    };
  },
};

const GLYPHS = "abcdef0123456789";
function rankStory(rank: number): StoryDef {
  return {
    id: `repos-${rank + 1}`,
    when: (v) => v.repos.length >= rank + 1,
    make({ v }) {
      const c = card(v, rank);
      const amb = ambient(98 + rank);
      const D0 = 0.4, HEAD = 0.2, SETTLE0 = D0 + 0.3, PER = Math.min(0.05, 1.2 / Math.max(1, c.nl.lines.join("").length));
      const DONE = SETTLE0 + c.nl.lines.join("").length * PER;
      let cache = { tick: -1, els: [] as El[] };
      const scrambled = (t: number) => {
        const tick = Math.floor(t * 20);
        if (tick === cache.tick) return cache.els;
        let idx = 0;
        const els = c.nl.lines.map((line, li) => {
          const s = [...line]
            .map((ch) => {
              const i = idx++;
              if (t >= SETTLE0 + i * PER || "-_.".includes(ch)) return ch;
              return GLYPHS[Math.floor(Math.abs(Math.sin(i * 91.7 + tick * 13.1)) * GLYPHS.length) % GLYPHS.length];
            })
            .join("");
          return place(textEl(s, c.nl.size, 0, CREAM, { font: "bold" }), { cx: W / 2, top: c.nameTop + li * (c.nl.size + 8) });
        });
        cache = { tick, els };
        return els;
      };
      return {
        end: cardEnd(c, DONE),
        // The rank, a tick per letter of the name settling, the folder lighting up, then the commits and the fact.
        cues: [
          text(HEAD, 2),
          ...ticks(SETTLE0, DONE, (t) => Math.floor((t - SETTLE0) / PER), 0.4),
          ...(DONE + LIGHT_LAND - D0 >= 0.6 ? [riser(DONE + LIGHT_LAND, DONE + LIGHT_LAND - D0, 0.6)] : []),
          hit(DONE + LIGHT_LAND, rank === 0 ? "slam" : "lock", rank === 0 ? 1 : 0.85),
          text(DONE + N_IN, 3, 0.6),
          ...(c.factEls.length ? [text(DONE + FACT_IN, 4, 0.6)] : []),
        ],
        draw(g, t) {
          amb(g, t, -8);
          g.globalAlpha = clamp((t - 0.1) / 0.3);
          if (t < DONE) bigFolder(g, c.fx, c.fy, BIG, false);
          g.globalAlpha = 1;
          if (t >= DONE) landed(g, c, t, DONE);
          fade(g, c.head, (t - HEAD) / 0.3);
          if (t >= D0) {
            if (t < DONE) scrambled(t).forEach((e) => e.real(g));
            else {
              const nk = clamp((t - DONE) / 0.3);
              scaled(g, W / 2, c.nameTop + c.nl.size / 2, 1 + 0.2 * (1 - outBack(nk)), () => c.names.forEach((e) => e.real(g)));
            }
          }
          fade(g, c.n, (t - DONE - N_IN) / 0.3);
          c.factEls.forEach((e, i) => fade(g, e, (t - DONE - FACT_IN - i * FACT_STEP) / 0.3));
        },
      };
    },
  };
}

export const repos3 = rankStory(2);
export const repos2 = rankStory(1);
export const repos1 = rankStory(0);
