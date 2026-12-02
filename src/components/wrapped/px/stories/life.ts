import { BODY, BORDER, CREAM, DIM, LIME, LV, MARGIN, MUTED, PX, W, clamp, cutTo, fadeText, fmt, label, outCubic, place, rnd, setSeed, sq, textEl, tr, wpx, type G } from "../core";
import type { StoryDef } from "../story";
import { fitLabel } from "./helpers-a";
import { ordinal } from "./helpers-c";

// The life chapter: you against last year, the repos born this year, your hour, the work
// nobody saw. Every scene is a piece of the city.

const GROUND = 556;

/** A tower whose windows light from the ground up to share `lit`; `on` is its window colour. */
function tower(g: G, x: number, w: number, h: number, lit: number, on: string, seed: number) {
  const S = PX.S;
  g.fillStyle = BODY;
  g.fillRect(x * S, (GROUND - h) * S, w * S, h * S);
  setSeed(seed);
  const per = Math.floor((w - 4) / 6);
  const floors = Math.floor((h - 3) / 7);
  for (let f = 0; f < floors; f++)
    for (let k = 0; k < per; k++) {
      const r = rnd();
      g.fillStyle = (f + 0.5) / floors < lit && r < 0.8 ? on : DIM;
      g.fillRect((x + 3 + k * 6 + (w - 4 - per * 6) / 2) * S, (GROUND - (f + 1) * 7 + 2) * S, 3 * S, 3 * S);
    }
}

function ground(g: G) {
  const S = PX.S;
  g.fillStyle = "#161618";
  g.fillRect(0, GROUND * S, W * S, 200 * S);
  g.fillStyle = BORDER;
  g.fillRect(0, GROUND * S, W * S, 3 * S);
}

// Last year's tower next to this year's, real proportions.
export const growth: StoryDef = {
  id: "growth",
  when: (v) => !!v.x && (v.x.lastYear ?? 0) >= 20 && v.total >= (v.x.lastYear ?? 0) * 1.2,
  make({ v }) {
    const x = v.x!;
    const last = x.lastYear!;
    const head = label(tr(`Your ${ordinal(x.ghYear)} year on GitHub`, `Seu ${ordinal(x.ghYear)} ano no GitHub`), 12, MUTED, { top: 96 });
    const ratio = v.total / last;
    const r1 = ratio.toFixed(1);
    const big = fitLabel(ratio >= 10 || r1.endsWith(".0") ? `${Math.round(ratio)}x` : `${r1.replace(".", tr(".", ","))}x`, [64, 48], LIME, { top: head.bottom + 18 });
    const line = fitLabel(tr(`the you of ${v.year - 1}`, `o você de ${v.year - 1}`), [16, 12], CREAM, { top: big.bottom + 14 });
    const MAXH = GROUND - line.bottom - 60;
    const hNow = MAXH, hLast = Math.max(17, MAXH / ratio);
    const BW = 84, x1 = W / 2 - BW - 18, x2 = W / 2 + 18;
    const yr1 = place(textEl(String(v.year - 1), 12, 0, MUTED), { cx: x1 + BW / 2, top: GROUND + 14 });
    const yr2 = place(textEl(String(v.year), 12, 0, LIME), { cx: x2 + BW / 2, top: GROUND + 14 });
    const n1 = place(textEl(fmt(last), 16, 0, MUTED), { cx: x1 + BW / 2, bottom: GROUND - hLast - 10 });
    const n2 = place(textEl(fmt(v.total), 16, 0, CREAM), { cx: x2 + BW / 2, bottom: GROUND - hNow - 10 });
    return {
      draw(g, t) {
        fadeText(g, head, t, 0);
        ground(g);
        const k1 = outCubic(clamp((t - 0.3) / 0.6));
        tower(g, x1, BW, hLast * k1, k1, MUTED, 3);
        const k2 = outCubic(clamp((t - 1.1) / 1.4));
        tower(g, x2, BW, Math.max(1, hNow * k2), k2, LIME, 4);
        fadeText(g, yr1, t, 0.3);
        fadeText(g, yr2, t, 1.1);
        fadeText(g, n1, t, 0.9);
        fadeText(g, n2, t, 2.5);
        fadeText(g, big, t, 2.8);
        fadeText(g, line, t, 3.1);
      },
    };
  },
};

// The repos born this year as little houses, in the order they were made; then the ones
// nobody touched in two months switch their lights off.
export const born: StoryDef = {
  id: "born",
  when: (v) => (v.x?.born.length ?? 0) >= 2,
  make({ v }) {
    const all = v.x!.born;
    const show = all.slice(0, 12);
    const alive = all.filter((r) => r.alive).length;
    const head = fitLabel(tr(`You started ${all.length} things this year.`, `Você começou ${all.length} coisas esse ano.`), [16, 12], CREAM, { top: 100 });
    const COLS = Math.min(3, show.length), CW = (W - 2 * MARGIN) / COLS;
    const HW = show.length <= 3 ? 64 : 44, HH = show.length <= 3 ? 48 : 30, RH = HH + 46;
    const rowsN = Math.ceil(show.length / COLS);
    const top0 = Math.max(head.bottom + 34, (head.bottom + 470) / 2 - (rowsN * RH) / 2);
    const houses = show.map((r, i) => {
      const cx = MARGIN + (i % COLS) * CW + CW / 2;
      const y = top0 + Math.floor(i / COLS) * RH;
      const ns = show.length <= 3 ? 12 : 8;
      const name = place(textEl(cutTo(r.name, ns, CW - 10), ns, 0, CREAM), { cx, top: y + HH + 10 });
      return { r, cx, y, name, at: 0.5 + i * 0.12 };
    });
    const more = all.length > show.length ? label(tr(`+${all.length - show.length} more`, `+${all.length - show.length} outros`), 12, MUTED, { top: top0 + Math.ceil(show.length / COLS) * RH - 6 }) : null;
    const OFF = 0.5 + show.length * 0.12 + 0.8;
    const punch =
      alive === 0
        ? tr("None of them made it.", "Nenhum sobreviveu.")
        : alive === all.length
          ? tr("All of them still lit. Respect.", "Todos acesos. Respeito.")
          : tr(`${alive} still ${alive === 1 ? "has its" : "have their"} lights on.`, `${alive} ${alive === 1 ? "continua" : "continuam"} com a luz acesa.`);
    const end = fitLabel(punch, [16, 12], LIME, { bottom: 527 });
    return {
      draw(g, t) {
        const S = PX.S;
        fadeText(g, head, t, 0);
        houses.forEach((h, i) => {
          const k = outCubic(clamp((t - h.at) / 0.3));
          if (k <= 0) return;
          const w = HW, bh = HH * k;
          // Dead repos go dark one after another.
          const dark = !h.r.alive && t > OFF + i * 0.08;
          g.fillStyle = BODY;
          g.fillRect((h.cx - w / 2) * S, (h.y + HH - bh) * S, w * S, bh * S);
          g.fillStyle = BORDER;
          g.fillRect((h.cx - w / 2 - 4) * S, (h.y + HH) * S, (w + 8) * S, 3 * S);
          if (k >= 1) {
            const per = Math.floor((w - 8) / 9), fl = Math.floor((HH - 6) / 8);
            for (let c = 0; c < per; c++)
              for (let f = 0; f < fl; f++) sq(g, (h.cx - (per * 9 - 5) / 2 + c * 9) * S, (h.y + 5 + f * 8) * S, 4 * S, dark ? DIM : LIME);
            h.name.real(g);
          }
        });
        if (more) fadeText(g, more, t, OFF - 0.4);
        fadeText(g, end, t, OFF + show.length * 0.08 + 0.4, 0.4);
      },
    };
  },
};

const hourLabel = (h: number) => tr(h === 0 ? "12 AM" : h < 12 ? `${h} AM` : h === 12 ? "12 PM" : `${h - 12} PM`, `${h}h`);
function hourLine(h: number) {
  if (h < 5) return tr("While everyone was asleep.", "Enquanto todo mundo dormia.");
  if (h < 9) return tr("Before the coffee.", "Antes do café.");
  if (h < 12) return tr("A morning person. Rare.", "Gente da manhã. Raridade.");
  if (h < 14) return tr("Lunch break? Never heard of it.", "Almoço? Nunca ouvi falar.");
  if (h < 18) return tr("Office hours. HR is proud.", "Horário comercial. O RH agradece.");
  if (h < 22) return tr("After work, the real work.", "Depois do trabalho, o trabalho de verdade.");
  return tr("One more commit before bed.", "Só mais um commit antes de dormir.");
}

// The day as a skyline: 24 towers, one per hour, the peak lit.
export const hours: StoryDef = {
  id: "hours",
  when: (v) => !!v.x?.hours && v.x.hours.reduce((a, b) => a + b, 0) >= 10,
  make({ v }) {
    const hs = v.x!.hours!;
    const peak = hs.indexOf(Math.max(...hs));
    const head = label(tr("Your hour", "Sua hora"), 16, MUTED, { top: 100 });
    const big = fitLabel(hourLabel(peak), [64, 48], LIME, { top: head.bottom + 18 });
    const end = fitLabel(hourLine(peak), [16, 12], CREAM, { top: big.bottom + 16 });
    const max = Math.max(...hs);
    const BW = (W - 2 * MARGIN) / 24;
    const MAXH = GROUND - end.bottom - 50;
    const ticks = [0, 6, 12, 18].map((h) => place(textEl(tr(h === 0 ? "12a" : h === 12 ? "12p" : h < 12 ? `${h}a` : `${h - 12}p`, `${h}h`), 8, 0, MUTED), { left: MARGIN + h * BW, top: GROUND + 10 }));
    return {
      draw(g, t) {
        const S = PX.S;
        fadeText(g, head, t, 0);
        ground(g);
        hs.forEach((n, h) => {
          const k = outCubic(clamp((t - 0.3 - h * 0.04) / 0.4));
          const bh = Math.max(n ? 6 : 2, (n / max) * MAXH) * k;
          g.fillStyle = h === peak && t > 1.6 ? LIME : n ? LV[2] : BORDER;
          g.fillRect((MARGIN + h * BW + 1) * S, (GROUND - bh) * S, (BW - 2) * S, bh * S);
        });
        ticks.forEach((e) => fadeText(g, e, t, 0.4));
        fadeText(g, big, t, 1.6);
        fadeText(g, end, t, 2.2, 0.4);
      },
    };
  },
};

// The work nobody saw: the year's grid, and a share of it goes behind a closed door.
export const hidden: StoryDef = {
  id: "hidden",
  when: (v) => !!v.x && v.x.priv >= 50 && v.x.priv / Math.max(1, v.total) >= 0.2,
  make({ v }) {
    const priv = v.x!.priv;
    const share = Math.min(1, priv / Math.max(1, v.total));
    const big = fitLabel(fmt(priv), [64, 48], LIME, { top: 104 });
    const line = fitLabel(tr("contributions nobody can see.", "contribuições que ninguém pode ver."), [16, 12], CREAM, { top: big.bottom + 16 });
    const end = fitLabel(
      tr(`${Math.round(share * 100)}% of your year happened behind closed doors.`, `${Math.round(share * 100)}% do seu ano aconteceu de portas fechadas.`),
      [12],
      MUTED,
      { bottom: 527 },
    );
    const cell = 5, gap = 1, cols = Math.ceil(v.levels.length / 7);
    const gx = (W - cols * (cell + gap)) / 2, gy = line.bottom + 60;
    const shut = Math.round(cols * share);
    const lock = place(textEl(tr("PRIVATE", "PRIVADO"), 12, 0, MUTED), { cx: W - gx - (shut * (cell + gap)) / 2, cy: gy + 3.5 * (cell + gap) });
    return {
      draw(g, t) {
        const S = PX.S;
        v.levels.forEach((lv, i) => {
          const col = Math.floor(i / 7), r = i % 7;
          if (t < 0.05 + col * 0.008) return;
          sq(g, (gx + col * (cell + gap)) * S, (gy + r * (cell + gap)) * S, cell * S - 1, LV[Math.max(0, Math.min(4, lv))]);
        });
        // The door slides in from the right over the private share.
        const k = outCubic(clamp((t - 1.0) / 0.8));
        if (k > 0) {
          const w = shut * (cell + gap) * k;
          g.fillStyle = "#121214";
          g.fillRect((W - gx - w) * S, (gy - 4) * S, w * S, (7 * (cell + gap) + 6) * S);
          g.strokeStyle = BORDER;
          g.lineWidth = 3 * S;
          g.strokeRect((W - gx - w) * S, (gy - 4) * S, w * S, (7 * (cell + gap) + 6) * S);
          if (k >= 1 && wpx(lock) < w - 8) lock.real(g);
        }
        fadeText(g, big, t, 1.8);
        fadeText(g, line, t, 2.1);
        fadeText(g, end, t, 2.6, 0.4);
      },
    };
  },
};
