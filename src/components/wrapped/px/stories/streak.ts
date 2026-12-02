import {
  BORDER, CREAM, GROUND, LIME, LV, MARGIN, MONTH_SHORT, MUTED, PX, W,
  clamp, cityLayout, drawCity, easeIO, fadeText, fitSize, label, place, textEl, wpx, type El, tr,
} from "../core";
import type { StoryDef } from "../story";
import { dayLabel } from "../view";
import { fitLabel } from "./helpers-a";

// S6g (approved): drag your guess ("How many days / in a row?"), lock it, then the run: the
// count with the date ticking, the streak filling in on the real contribution graph, its months
// lit in the city, your guess on the track, and the verdict.

// inverse of easeIO, to know when the run passes a day
function invEase(y: number) {
  let lo = 0, hi = 1;
  for (let i = 0; i < 30; i++) {
    const m = (lo + hi) / 2;
    if (easeIO(m) < y) lo = m;
    else hi = m;
  }
  return lo;
}

export const streak: StoryDef = {
  id: "streak",
  when: (v) => !!v.streak,
  make({ v, host, now }) {
    const S = PX.S;
    const st = v.streak ?? { n: 1, from: 0, to: 0 };
    const N = Math.max(1, st.n), start = st.from;
    // A streak still going on the last day GitHub returned hasn't ended: no break square, no "ended on".
    const running = st.to >= v.counts.length - 1;
    const yearLen = Date.UTC(v.year + 1, 0, 1) / 864e5 - Date.UTC(v.year, 0, 1) / 864e5;
    const dayName = (doy: number) => dayLabel(v.year, doy);

    const q1 = label(tr("How many days", "Quantos dias"), 20, CREAM, { top: 96 });
    const q2 = label(tr("in a row?", "seguidos?"), 20, CREAM, { top: q1.bottom + 16 });
    // The slider suits the streak: room above it, never past the year.
    const base = N < 15 ? 30 : N < 45 ? 60 : 120;
    const MAXD = Math.max(N, Math.min(yearLen, Math.max(base, Math.ceil((N * 1.3) / 10) * 10)));
    const start0 = Math.max(1, Math.round(MAXD / 4));
    const box = document.createElement("div");
    box.className = "guess";
    box.style.top = q2.bottom + 50 + "px";
    const val = document.createElement("div");
    val.className = "val";
    val.textContent = String(start0);
    const inp = document.createElement("input");
    inp.type = "range";
    inp.min = "1";
    inp.max = String(MAXD);
    inp.value = String(start0);
    const lock = document.createElement("button");
    lock.textContent = tr("Lock it", "Cravar");
    box.append(val, inp, lock);
    host.appendChild(box);
    inp.oninput = () => {
      val.textContent = inp.value;
    };
    const stop = (e: Event) => e.stopPropagation();
    box.addEventListener("click", stop);
    box.addEventListener("pointerdown", stop);
    let guess = 0;
    let at: number | null = null;
    lock.onclick = () => {
      if (at !== null) return;
      guess = +inp.value;
      at = now();
      box.style.transition = "opacity .3s";
      box.style.opacity = "0";
      box.style.pointerEvents = "none";
    };

    // The day counter's digits: one size for every value (the final one fills the width, max 120).
    const NUM_TOP = 92;
    const size = Math.min(120, fitSize(String(N), W - 2 * MARGIN));
    const nums = new Map<number, El>();
    const numEl = (n: number) => {
      let e = nums.get(n);
      if (!e) nums.set(n, (e = label(String(n), size, LIME, { top: NUM_TOP })));
      return e;
    };
    const numProbe = numEl(N);
    const dates = new Map<number, El>();
    const dateEl = (d: number) => {
      let e = dates.get(d);
      if (!e) dates.set(d, (e = label(dayName(d), 12, MUTED, { top: numProbe.bottom + 14 })));
      return e;
    };
    const unit = label(N === 1 ? tr("day in a row", "dia seguido") : tr("days in a row", "dias seguidos"), 16, CREAM, { top: numProbe.bottom + 14 });

    // The graph: one column per week (Sunday on top), the streak's days plus the day it broke.
    const wd0 = new Date(Date.UTC(v.year, 0, 1 + start)).getUTCDay();
    const cells = Array.from({ length: N + (running ? 0 : 1) }, (_, i) => {
      const k = wd0 + i;
      return { col: Math.floor(k / 7), row: k % 7, lv: i < N ? Math.max(1, v.levels[start + i] ?? 1) : 0 };
    });
    const cols = cells[cells.length - 1].col + 1;
    // 13 + 3 like the approved screen; a long streak shrinks the squares to keep the margins.
    const pitch = Math.min(16, (W - 2 * MARGIN) / (cols - 3 / 16));
    const CELL = (pitch * 13) / 16, GAP = (pitch * 3) / 16;
    const gw = cols * pitch - GAP;
    const GX = (W - gw) / 2, GY = unit.bottom + 30;
    const TRACK = { x: MARGIN, w: W - 2 * MARGIN, y: GY + 7 * pitch + 34 };
    const xOf = (d: number) => TRACK.x + (d / MAXD) * TRACK.w;

    // Which month each streak day falls in, and how many days each month holds.
    const monthOf = Array.from({ length: N }, (_, i) => new Date(Date.UTC(v.year, 0, 1 + start + i)).getUTCMonth());
    const PER_MONTH: number[] = Array<number>(12).fill(0);
    monthOf.forEach((m) => PER_MONTH[m]++);
    const blds = cityLayout(v.months);
    const ms = PER_MONTH.map((c, i) => (c ? i : -1)).filter((i) => i >= 0);
    const m0 = Math.min(...ms), m1 = Math.max(...ms), b0 = blds[m0], b1 = blds[m1];
    const sl = textEl(ms.length > 1 ? `${MONTH_SHORT[m0]} – ${MONTH_SHORT[m1]}` : MONTH_SHORT[m0], 12, 0, CREAM);
    const slw = wpx(sl);
    const streetLabel = place(sl, { cx: Math.min(W - MARGIN - slw / 2, Math.max(MARGIN + slw / 2, (b0.x + b1.x + b1.w) / 2)), top: GROUND + 16 });
    const ended = running ? null : label(tr(`It ended on ${dayName(start + N)}.`, `Acabou em ${dayName(start + N)}.`), 12, MUTED, { top: TRACK.y + 70 });
    let you: El | null = null;
    let verdictEl: El | null = null;
    const RUN = 3.2, T0 = 0.6;

    return {
      draw(g, t) {
        const a = at === null ? null : t - at;
        const run = a === null ? 0 : clamp((a - T0) / RUN);
        const n = Math.max(1, Math.round(easeIO(run) * N));
        const done = a !== null && run >= 1;
        const tDone = (at ?? 0) + T0 + RUN;
        // The city: the streak lives in its months. Those buildings light floor by floor as the run crosses them; the rest step back.
        const days = a === null || a < T0 - 0.2 ? 0 : n;
        drawCity(g, t, blds, (i) => {
          const total = PER_MONTH[i];
          if (!total) return { dim: a === null ? 0 : 0.65 * clamp(a / 0.4), blink: a === null };
          if (done) return { on: 1 };
          if (a === null) return { blink: true };
          let got = 0;
          for (let d = 0; d < days; d++) if (monthOf[d] === i) got++;
          return { on: got / total };
        });
        // the street names the months the streak lived in
        if (a !== null) {
          g.globalAlpha = clamp((a - T0) / 0.4);
          streetLabel.real(g);
          g.globalAlpha = 1;
        }
        // the question, until the lock; then it fades out
        const qa = a === null ? 1 : 1 - clamp(a / 0.3);
        if (qa > 0) {
          g.globalAlpha = qa;
          q1.real(g);
          q2.real(g);
          g.globalAlpha = 1;
        }
        if (a === null || a < T0 - 0.2) return;
        const appear = clamp((a - T0 + 0.2) / 0.3);
        g.globalAlpha = appear;
        // number, and under it the date ticking (then "days in a row")
        numEl(n).real(g);
        if (!done) dateEl(start + n - 1).real(g);
        // the graph: empty squares first, each day fills in its real green as the run reaches it
        cells.forEach((c, i) => {
          const x = GX + c.col * pitch, y = GY + c.row * pitch;
          if (i === N) {
            // the day it broke: an empty square, outlined once the run stops
            if (!done) return;
            const on = Math.floor((t - tDone) * 3) % 2 === 0 || t - tDone > 1.2;
            g.fillStyle = LV[0];
            g.fillRect(x * S, y * S, CELL * S, CELL * S);
            if (on) {
              const lw = Math.min(2, CELL / 4);
              g.strokeStyle = MUTED;
              g.lineWidth = lw * S;
              g.strokeRect((x + lw / 2) * S, (y + lw / 2) * S, (CELL - lw) * S, (CELL - lw) * S);
            }
            return;
          }
          g.fillStyle = i < n ? LV[c.lv] : LV[0];
          g.fillRect(x * S, y * S, CELL * S, CELL * S);
        });
        // the track: the run fills lime; your guess flashes when the run goes past it
        g.fillStyle = BORDER;
        g.fillRect(TRACK.x * S, TRACK.y * S, TRACK.w * S, 3 * S);
        g.fillStyle = LIME;
        g.fillRect(TRACK.x * S, TRACK.y * S, (xOf(n) - TRACK.x) * S, 3 * S);
        const passAt = guess <= N ? T0 + RUN * invEase(guess / N) : null;
        const since = passAt === null ? -1 : a - passAt;
        const pop = since >= 0 && since < 0.35;
        const mh = pop ? 31 : 23;
        g.fillStyle = pop ? LIME : since >= 0 ? MUTED : CREAM;
        g.fillRect((xOf(guess) - 1) * S, (TRACK.y + 1.5 - mh / 2) * S, 3 * S, mh * S);
        if (!you) {
          const ye = textEl(tr(`You: ${guess}`, `Você: ${guess}`), 12, 0, CREAM);
          const yw = wpx(ye);
          you = place(ye, { cx: Math.min(W - MARGIN - yw / 2, Math.max(MARGIN + yw / 2, xOf(guess))), top: TRACK.y + 20 });
        }
        if (since >= 0) g.globalAlpha = appear * 0.5;
        you.real(g);
        g.globalAlpha = 1;
        if (done) {
          fadeText(g, unit, t, tDone + 0.1);
          const verdict = guess === N ? tr("Spot on.", "Na mosca.") : guess < N ? tr(`${N - guess} more than you thought.`, `${N - guess} a mais do que você achou.`) : tr(`${guess - N} less than you thought.`, `${guess - N} a menos do que você achou.`);
          if (!verdictEl) verdictEl = fitLabel(verdict, [16, 12], CREAM, { top: TRACK.y + 46 });
          fadeText(g, verdictEl, t, tDone + 0.4);
          if (ended) fadeText(g, ended, t, tDone + 1.3);
        }
      },
      dispose() {
        box.remove();
      },
    };
  },
};
