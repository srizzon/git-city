import {
  BLEED, BODY, BORDER, CREAM, DIM, GROUND, H, LIME, MARGIN, MUTED, PX, RAISED, W,
  clamp, fadeText, fitTo, fmt, label, place, textEl, wpx, type El, tr, duelLine,
} from "../core";
import type { StoryDef } from "../story";
import { fitLabel } from "./helpers-a";
import { WD_PLURAL, WD_SHORT } from "../view";

// S7 (approved): the two busiest weekdays, one tower each, growing through the year in one
// continuous 7.5 s take with the score on the roofs. At the end the winner lights up, the other
// goes dark, and the answer replaces the question.

export const weekday: StoryDef = {
  id: "weekday",
  when: (v) => !!v.duel,
  make({ v }) {
    const S = PX.S;
    const duel = v.duel ?? { a: 0, b: 1, flips: 0 };
    const TODAY = Math.max(0, v.counts.length - 1);
    const cum: number[][] = [];
    const run = [0, 0, 0, 0, 0, 0, 0];
    for (let d = 0; d <= TODAY; d++) {
      run[(v.jan1Mon + d) % 7] += v.counts[d] ?? 0;
      cum.push(run.slice());
    }
    const fin = cum[TODAY];
    const [A, B] = fin[duel.b] > fin[duel.a] ? [duel.b, duel.a] : [duel.a, duel.b];
    const tie = fin[A] === fin[B];
    const flips = duel.flips;

    // the question says what the towers are; the answer replaces it
    const q1 = label(tr("What day do you", "Em que dia você"), 20, CREAM, { top: 96 });
    const q2 = label(tr("code the most?", "mais programa?"), 20, CREAM, { top: q1.bottom + 16 });
    // three tiers, each said once (the roofs already show the scores):
    // the answer big in lime, the margin in cream, the fun fact small and muted
    const won = label(WD_PLURAL[A], fitTo(WD_PLURAL[A], W - 2 * MARGIN, 40), LIME, { top: 100 });
    const cap1 = fitLabel(duelLine(B, tie ? 0 : fin[A] - fin[B]), [16, 12], CREAM, { top: won.bottom + 18 });
    const cap2Text = flips === 0 ? (tie ? null : tr("and never lost the lead", "e nunca perderam a liderança")) : flips === 1 ? tr("after 1 lead change", "depois de 1 virada") : tr(`after ${flips} lead changes`, `depois de ${flips} viradas`);
    const cap2 = label(cap2Text ?? "after 0 lead changes", 12, MUTED, { top: cap1.bottom + 26 });
    // towers
    const TWW = 92, CL = W / 2 - 66, CR = W / 2 + 66;
    const NS = fitTo(fmt(Math.max(fin[A], 1)), 120, 24);
    const TOP_LIMIT = cap2.bottom + 60, TOWER = GROUND - TOP_LIMIT; // the winner's final height
    const top = Math.max(1, fin[A]);
    const nums = new Map<string, El>();
    const numEl = (val: number, on: boolean) => {
      const k = val + ":" + on;
      let e = nums.get(k);
      if (!e) nums.set(k, (e = place(textEl(fmt(val), NS, 0, on ? LIME : CREAM), { left: 0, bottom: 0 })));
      return e;
    };
    const pair: [number, number][] = [[A, CL], [B, CR]];
    const names = pair.map(([wd, cx]) => [
      place(textEl(WD_SHORT[wd], 16, 0, MUTED), { cx, top: GROUND + 14 }),
      place(textEl(WD_SHORT[wd], 16, 0, LIME), { cx, top: GROUND + 14 }),
    ]);
    const T0 = 0.6, RACE = 7.5, END = T0 + RACE;
    // one continuous clock: the year flows without stops and slows down into the finish
    const dayF = (t: number) => TODAY * (1 - Math.pow(1 - clamp((t - T0) / RACE), 2.4));
    // each weekday only scores once a week: sample week ends and glide between them
    const valAt = (x: number, wd: number) => {
      const w = x / 7, k0 = Math.floor(w), d0 = Math.min(TODAY, k0 * 7), d1 = Math.min(TODAY, (k0 + 1) * 7), f = w - k0;
      return x >= TODAY ? cum[TODAY][wd] : cum[d0][wd] + (cum[d1][wd] - cum[d0][wd]) * f;
    };

    return {
      draw(g, t) {
        const x = t < T0 ? 0 : dayF(t);
        const done = t > END + 0.4;
        const c = [0, 0, 0, 0, 0, 0, 0];
        if (t >= T0) {
          c[A] = valAt(x, A);
          c[B] = valAt(x, B);
        }
        // no highlight during the race; at the end the winner lights up, the other goes dark (a tie keeps both)
        const fadeOut = clamp((t - END - 0.1) / 0.5);
        g.fillStyle = RAISED;
        g.fillRect(0, GROUND * S, W * S, (H + BLEED - GROUND) * S);
        g.fillStyle = BORDER;
        g.fillRect(0, GROUND * S, W * S, 3 * S);
        pair.forEach(([wd, cx], i) => {
          const win = (wd === A || tie) && t > END;
          const lose = !tie && wd === B && t > END;
          const h = Math.max(8, (c[wd] / top) * TOWER), x0 = cx - TWW / 2;
          g.fillStyle = BODY;
          g.fillRect(x0 * S, (GROUND - h) * S, TWW * S, h * S);
          for (let f = 0; f * 7 + 10 <= h; f++)
            for (let k = 0; k < 12; k++) {
              const r = ((f * 37 + k * 11 + i * 5) % 23) / 23;
              const on = (lose ? r > fadeOut : true) && Math.sin(t * (0.35 + ((f * 3 + k) % 5) * 0.12) + f * 1.7 + k * 2.3) > -0.3;
              g.fillStyle = on ? LIME : DIM;
              g.fillRect((x0 + 6 + k * 7) * S, (GROUND - 9 - f * 7) * S, 3 * S, 3 * S);
            }
          // the score on the roof
          const e = numEl(Math.round(c[wd]), win), ew = wpx(e), roof = GROUND - h;
          g.save();
          g.translate(cx * S, (roof - 10) * S);
          g.translate((-ew / 2) * S, 0);
          e.real(g);
          g.restore();
          names[i][win ? 1 : 0].real(g);
        });
        // the question holds until the end; then the answer takes its place
        if (!done) {
          q1.real(g);
          q2.real(g);
        } else {
          fadeText(g, won, t, END + 0.4);
          fadeText(g, cap1, t, END + 0.8);
          if (cap2Text) fadeText(g, cap2, t, END + 1.3);
        }
      },
    };
  },
};
