import { TOP, CREAM, LIME, LV, PX, TEXT_EDGE, W, clamp, fmt, label, tr, type El, type G } from "../core";
import { ambient } from "../scene";
import type { StoryDef } from "../story";
import type { View } from "../view";
import { fitLines } from "./helpers-c";

// The Volume chapter's hook (approved 2026-12-02), written to COPY.md: no number in the words, a
// headline and a dry second line that turns it into a joke about coding with AI. Under them, the next
// screen's total waits masked: one tiny contribution graph per digit, flickering. Each dev gets one of
// the three jokes, picked from the login so a replay keeps the same one. The total story starts from
// this frame (hookScene), so the two read as one shot.

const fade = (g: G, el: El, a: number) => {
  if (a <= 0) return;
  g.globalAlpha = Math.min(1, a);
  el.real(g);
  g.globalAlpha = 1;
};

const MAXW = W - 2 * TEXT_EDGE;

// Copy is a thunk: tr() must run after the player sets the language.
const JOKES: [() => [string, string], number][] = [
  // The claim, then the doubt.
  [() => [tr("You wrote a lot of code this year.", "Você escreveu muito código esse ano."), tr("Well. Someone did.", "Bom. Alguém escreveu.")], 41],
  // The keyboard was quiet; the AI wasn't.
  [() => [tr("Your keyboard had a quiet year.", "Seu teclado teve um ano tranquilo."), tr("Your AI didn't.", "Sua IA, nem tanto.")], 42],
  // Coding by hand, teased.
  [() => [tr("You coded a lot this year.", "Você codou muito esse ano."), tr("By hand? Cute.", "Na mão? Que fofo.")], 43],
];

/** The hook's layout for this dev: its text, and the masked number drawn at an offset. */
export function hookScene(v: View) {
  let hash = 0;
  for (const ch of v.login.toLowerCase()) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const [copy, seed] = JOKES[hash % JOKES.length];
  const [head, sub] = copy();
  const hl = fitLines(head, MAXW, [[24, 2], [20, 3], [16, 3]], "bold");
  const sl = fitLines(sub, MAXW, [[16, 2], [12, 3]]);
  // The masked total: the real number's digits, each a 3x5 block of squares.
  const glyphs = fmt(v.total).split("");
  const SQ = 6, SG = 2, DW = 3 * SQ + 2 * SG, DH = 5 * SQ + 4 * SG, DG = 8, CW = SQ;
  const numW = glyphs.reduce((a, c) => a + (/\d/.test(c) ? DW : CW) + DG, -DG);
  const headH = hl.lines.length * hl.size + (hl.lines.length - 1) * 8;
  const subH = sl.lines.length * sl.size + (sl.lines.length - 1) * 10;
  const top = TOP; // the page's first line, under the header (core TOP)
  const heads = hl.lines.map((l, i) => label(l, hl.size, LIME, { top: top + i * (hl.size + 8), font: "bold" }));
  const subTop = top + headH + 16;
  const subs = sl.lines.map((l, i) => label(l, sl.size, CREAM, { top: subTop + i * (sl.size + 10) }));
  const NT = subTop + subH + 40, NL = Math.round((W - numW) / 2);
  return {
    seed,
    heads,
    subs,
    /** The masked number's centre, so the next screen can take it from there. */
    cy: NT + DH / 2,
    /** Draws the scrambling blocks, moved by `dy`, at alpha `a`. */
    blocks(g: G, t: number, a: number, dy = 0) {
      if (a <= 0) return;
      const S = PX.S;
      g.globalAlpha = Math.min(1, a);
      let x = NL;
      const tick = Math.floor(t * 8);
      glyphs.forEach((c, gi) => {
        if (!/\d/.test(c)) {
          g.fillStyle = LV[2];
          g.fillRect(x * S, (NT + dy + DH - SQ) * S, CW * S, SQ * S);
          x += CW + DG;
          return;
        }
        for (let r = 0; r < 5; r++)
          for (let q = 0; q < 3; q++) {
            // A cheap hash per square and tick: the digit scrambles like a graph that won't settle.
            const h = Math.sin((gi * 15 + r * 3 + q) * 12.9898 + tick * 78.233) * 43758.5453;
            g.fillStyle = LV[Math.floor((h - Math.floor(h)) * 5)];
            g.fillRect((x + q * (SQ + SG)) * S, (NT + dy + r * (SQ + SG)) * S, SQ * S, SQ * S);
          }
        x += DW + DG;
      });
      g.globalAlpha = 1;
    },
  };
}

export const volumeHook: StoryDef = {
  id: "volume-hook",
  when: (v) => v.total > 0,
  make({ v }) {
    const s = hookScene(v);
    const amb = ambient(s.seed);
    const H0 = 0.15, N0 = 0.7, S0 = 1.4, END = S0 + 0.6;
    return {
      end: END,
      // The music goes behind a wall (the number is hidden; the total opens it on its slam), and the
      // masked digits crackle as they scramble in.
      cues: [{ at: 0, sfx: "muffle", dur: 0.6 }, { at: N0, sfx: "static", gain: 0.45 }],
      draw(g, t) {
        amb(g, t, -8);
        s.heads.forEach((e) => fade(g, e, (t - H0) / 0.3));
        // The punchline waits a beat.
        s.subs.forEach((e) => fade(g, e, (t - S0) / 0.3));
        s.blocks(g, t, (t - N0) / 0.4);
      },
    };
  },
};
