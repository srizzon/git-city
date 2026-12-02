import {
  CREAM, GROUND, LIME, MONTH_NAMES, MUTED, PX, W,
  clamp, cityLayout, drawCity, fmt, outCubic, textEl, type CityMode, type G, tr,
} from "../core";
import type { StoryDef } from "../story";
import { fitLabel, plural } from "./helpers-a";

// Story 3, variant S3b (approved): the camera closes in on the busiest month, the others dim,
// the tower lights floor by floor, and a thin line from its roof across to the runner-up shows
// by how much it won.

export const bestMonth: StoryDef = {
  id: "best-month",
  when: (v) => v.total > 0,
  make({ v }) {
    const MONTHS = v.months, BEST = v.bestMonth;
    const blds = cityLayout(MONTHS);
    const Z = 0.4, ZD = 1.1;
    // The runner-up only counts if it has contributions; a single-month year frames the winner alone.
    const hasRival = MONTHS[v.runnerUpMonth] > 0 && v.runnerUpMonth !== BEST;
    const vs = hasRival ? v.runnerUpMonth : BEST;
    const b = blds[BEST], r = blds[vs], diff = MONTHS[BEST] - MONTHS[vs];
    // Frame both towers (the winner and the one it's compared with), never closer than x3.
    const left = Math.min(r.x, b.x), right = Math.max(r.x + r.w, b.x + b.w);
    const big = Math.min(3, (W - 56) / (right - left)), mid = (left + right) / 2;
    const k = (t: number) => outCubic(clamp((t - Z) / ZD));
    const r1 = fitLabel(MONTH_NAMES[BEST], [48, 40, 32], LIME, { top: 110 });
    const r2 = fitLabel(`${fmt(MONTHS[BEST])} ${plural(MONTHS[BEST], tr("contribution", "contribuição"), tr("contributions", "contribuições"))}`, [16, 12], CREAM, { top: r1.bottom + 16 });
    const note = !hasRival ? tr("Your only month with code", "Seu único mês com código") : diff === 0 ? tr(`Tied with ${MONTH_NAMES[vs]}`, `Empatou com ${MONTH_NAMES[vs]}`) : tr(`${fmt(diff)} more than ${MONTH_NAMES[vs]}`, `${fmt(diff)} a mais que ${MONTH_NAMES[vs]}`);
    const r3 = fitLabel(note, [16, 12], MUTED, { top: r2.bottom + 12 });
    const plus = textEl(`+${fmt(diff)}`, 12, 0, CREAM);
    const mode = (): CityMode => ({ blink: true });

    return {
      draw(g: G, t: number) {
        const S = PX.S;
        const z = k(t), sc = 1 + (big - 1) * z, cx = mid;
        g.save();
        g.translate((W / 2 - cx) * z * S, 0);
        drawCity(g, t, blds, (i) => (i === BEST ? (z < 0.6 ? mode() : { on: outCubic(clamp((t - Z - ZD * 0.6) / 0.7)) }) : { ...mode(), dim: z }), {
          zoom: { ox: cx, oy: GROUND, k: sc },
        });
        g.restore();
        const a = t - Z - ZD;
        // The difference: a line at the tower's roof reaching over the runner-up, and the gap labelled.
        const d = clamp((a - 0.5) / 0.4);
        if (hasRival && d > 0) {
          const X = (x: number) => (W / 2 - cx) * z + cx + (x - cx) * sc;
          const Y = (h: number) => GROUND - h * sc;
          const x0 = Math.min(X(r.x), X(b.x)), x1 = Math.max(X(r.x + r.w), X(b.x + b.w));
          g.fillStyle = CREAM;
          g.globalAlpha = d;
          g.fillRect(x0 * S, Y(b.h) * S - S, (x1 - x0) * d * S, 2 * S); // roof line of the winner
          g.fillRect(X(r.x) * S, Y(r.h) * S - S, (X(r.x + r.w) - X(r.x)) * S, 2 * S); // the runner-up's roof
          if (diff > 0) {
            const lx = r.x < b.x ? (X(r.x + r.w) + X(b.x)) / 2 : (X(b.x + b.w) + X(r.x)) / 2, ly = (Y(b.h) + Y(r.h)) / 2;
            g.save();
            g.translate(lx * S - plus.box.x - plus.box.w / 2, ly * S - plus.box.y - 6 * S - ((Y(r.h) - Y(b.h)) * S) / 2 - 8 * S);
            plus.real(g);
            g.restore();
          }
          g.globalAlpha = 1;
        }
        if (a > 0) {
          g.globalAlpha = clamp(a / 0.3);
          r1.real(g);
          r2.real(g);
          r3.real(g);
          g.globalAlpha = 1;
        }
      },
    };
  },
};
