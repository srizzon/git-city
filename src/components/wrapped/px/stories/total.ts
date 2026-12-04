import {
  BLEED, BORDER, CREAM, DIM, GROUND, H, LIME, MARGIN, MONTH_NAMES, MUTED, PX, W,
  clamp, fadeText, fitSize, fmt, label, outCubic, place, rnd, setSeed, textEl,
  type El, type G, tr,
} from "../core";
import type { StoryDef } from "../story";
import { plural } from "./helpers-a";

// Story 2, variant S2c (approved): the city grows month by month while the count climbs; then
// "contributions in YEAR" and "More than X% / of the devs in Git City".

// The month city from the opening; heightAt(i, t) gives each building's share of its full height.
function city(months: number[], heightAt: (i: number, t: number) => number) {
  setSeed(5);
  const n = 12, gap = 4, bw = (W - 24 - gap * (n - 1)) / n, max = Math.max(1, ...months), U = 7;
  const blds = months.map((m, i) => {
    const floors = Math.max(2, Math.round((m / max) * 16));
    const x = 12 + i * (bw + gap), per = Math.floor((bw - 4) / 6);
    const wins: { x: number; y: number; ph: number; sp: number }[] = [];
    for (let f = 0; f < floors; f++)
      for (let k = 0; k < per; k++) wins.push({ x: x + 3 + k * 6 + (bw - 4 - per * 6) / 2, y: GROUND - (f + 1) * U + 2, ph: rnd() * 6, sp: 0.3 + rnd() * 1.1 });
    return { x, h: floors * U + 3, wins };
  });
  return (g: G, t: number) => {
    const S = PX.S;
    g.fillStyle = "#161618";
    g.fillRect(0, GROUND * S, W * S, (H + BLEED - GROUND) * S);
    g.fillStyle = BORDER;
    g.fillRect(0, GROUND * S, W * S, 3 * S);
    blds.forEach((b, i) => {
      const k = heightAt(i, t);
      if (k <= 0) return;
      const h = b.h * k;
      g.fillStyle = "#1c1c20";
      g.fillRect(b.x * S, (GROUND - h) * S, bw * S, h * S);
      for (const w of b.wins) {
        if (w.y < GROUND - h) continue;
        g.fillStyle = Math.sin(t * w.sp + w.ph) > -0.1 ? LIME : DIM;
        g.fillRect(w.x * S, w.y * S, 3 * S, 3 * S);
      }
    });
  };
}

export const total: StoryDef = {
  id: "total",
  when: (v) => v.total > 0,
  make({ v }) {
    const months = v.months, TOTAL = v.total;
    const RUN = 2.4, A0 = 0.3, per = RUN / 12;
    const grow = city(months, (i, t) => outCubic(clamp((t - A0 - i * per) / per)));
    const cum: number[] = [];
    months.reduce((a, b, i) => (cum[i] = a + b), 0);
    // One number size for the whole count: the final total fills the width. Small totals keep the
    // size a four-digit one would get, so a "7" doesn't swallow the screen.
    const full = W - 2 * MARGIN;
    const NS = TOTAL >= 1000 ? fitSize(fmt(TOTAL), full) : Math.min(fitSize(fmt(TOTAL), full), fitSize("8,888", full));

    // Layout as approved: number at 150, then the label, then the "More than X%" block.
    const TOP = 150;
    const probe = place(textEl(fmt(TOTAL), NS, 0, LIME), { cx: W / 2, top: TOP });
    const capsAt = (numBottom: number) => {
      const lab = label(`${plural(TOTAL, tr("contribution", "contribuição"), tr("contributions", "contribuições"))} ${tr("in", "em")} ${v.year}`, 16, CREAM, { top: numBottom + 18 });
      const l1 = label(tr("More than", "Mais que"), 16, MUTED, { top: lab.bottom + 44 });
      const pct = place(textEl((v.beatPercent ?? 94) + "%", 48, 0, LIME), { cx: W / 2, top: l1.bottom + 12 });
      const l2 = label(tr("of the devs in Git City", "dos devs da Git City"), 16, MUTED, { top: pct.bottom + 12 });
      return { lab, l1, pct, l2 };
    };
    // Only brag when it's true: without a rank, or under half the city, the block goes and the
    // number + label sit where the whole group's centre was.
    const brag = v.beatPercent !== null && v.beatPercent >= 50;
    let top = TOP;
    if (!brag) {
      const full0 = capsAt(probe.bottom);
      const mid = (TOP + full0.l2.bottom) / 2;
      const groupH = probe.bottom - TOP + 18 + (full0.lab.bottom - full0.lab.box.y / PX.S);
      top = Math.round(mid - groupH / 2);
    }
    const numAt = (str: string) => place(textEl(str, NS, 0, LIME), { cx: W / 2, top });
    const final = numAt(fmt(TOTAL));
    const cap = capsAt(final.bottom);
    const monthLabels = MONTH_NAMES.map((m) => label(m, 16, MUTED, { top: final.bottom + 18 }));

    // The count changes most frames; build its pixels only when the string changes.
    let lastStr = "";
    let lastEl: El = final;
    return {
      draw(g, t) {
        grow(g, t);
        const x = (t - A0) / per, m = Math.max(0, Math.min(11, Math.floor(x))), f = clamp(x - m);
        const n = t < A0 ? 0 : x >= 12 ? TOTAL : (m ? cum[m - 1] : 0) + months[m] * outCubic(f);
        let el = final;
        if (x < 12) {
          const s = fmt(n);
          if (s !== lastStr) {
            lastStr = s;
            lastEl = numAt(s);
          }
          el = lastEl;
        }
        el.real(g);
        if (x < 12) monthLabels[m].real(g);
        const done = A0 + RUN;
        fadeText(g, cap.lab, t, done);
        if (brag) {
          fadeText(g, cap.l1, t, done + 0.5);
          fadeText(g, cap.pct, t, done + 0.65);
          fadeText(g, cap.l2, t, done + 0.8);
        }
      },
    };
  },
};
