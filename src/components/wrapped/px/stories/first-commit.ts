import { TOP, BORDER, CREAM, LIME, LV, MUTED, PX, RAISED, TEXT_EDGE, W, clamp, cutTo, easeIO, L, label, outBack, tr, type El, type G } from "../core";
import { dayLabel, type CommitView } from "../view";
import { ambient } from "../scene";
import type { StoryDef } from "../story";
import { clean, fitMessage, typer } from "./helpers-c";
import { chime, hit, riser, tease, text, ticks } from "../sound";

const MAXW = W - 2 * TEXT_EDGE;

// The year's first commit, as two screens (the dev taps between them, like Spotify):
// 1. the tease: the year's squares go dark day by day, back to the day of the first commit
// 2. the reveal: that day's square grows into a terminal window and git prints the commit.

/** How far into an outBack ease it first reaches its final value (it overshoots after). */
const SETTLE = 5 / 12;

const fade = (g: G, el: El, a: number) => {
  if (a <= 0) return;
  g.globalAlpha = Math.min(1, a);
  el.real(g);
  g.globalAlpha = 1;
};

export const firstCommitRewind: StoryDef = {
  id: "first-commit-rewind",
  when: (v) => !!v.x?.first,
  make({ v }) {
    const c = v.x!.first!;
    const firstDoy = c.doy;
    const R0 = 0.6, R1 = 3.4, LAND = 0.3;
    // The year's squares: months as rows, days as columns.
    const C = 8, GAP = 1, COLS = 31, ROWS = 12;
    const GW = COLS * (C + GAP) - GAP, GH = ROWS * (C + GAP) - GAP;
    const groupH = 16 + 26 + 48 + 34 + GH;
    const top = TOP; // the page's first line, under the header (core TOP)
    const head = label(tr("Rewinding your year.", "Rebobinando seu ano."), 16, CREAM, { top, font: "bold" });
    const DATE_T = head.bottom + 26;
    const GT = DATE_T + 48 + 34, GL = Math.round((W - GW) / 2);
    const cells: { x: number; y: number; lv: number }[] = [];
    for (let doy = 0; doy < v.levels.length; doy++) {
      const d = new Date(Date.UTC(v.year, 0, 1 + doy));
      if (d.getUTCFullYear() !== v.year) break;
      cells.push({ x: GL + (d.getUTCDate() - 1) * (C + GAP), y: GT + d.getUTCMonth() * (C + GAP), lv: v.levels[doy] ?? 0 });
    }
    // The rewind starts on the last day with contributions and goes dark back to the first commit.
    let lastDay = cells.length - 1;
    while (lastDay > firstDoy && !cells[lastDay].lv) lastDay--;
    const labels = new Map<number, El>();
    const dateEl = (doy: number) => {
      if (!labels.has(doy)) labels.set(doy, label(dayLabel(v.year, doy), 48, LIME, { top: DATE_T, font: "hero" }));
      return labels.get(doy)!;
    };
    // Make the labels up front so the rewind doesn't stall building them mid-run.
    for (let d = firstDoy; d <= lastDay; d++) dateEl(d);
    const cur = (t: number) => Math.round(firstDoy + (lastDay - firstDoy) * (1 - easeIO(clamp((t - R0) / (R1 - R0)))));
    const amb = ambient(11);
    return {
      end: R1 + 0.6,
      // A swell under the rewind, a tick each day it steps back, a chime when the first day settles.
      cues: [tease(0.05, R1), text(0.05, 2), ...ticks(R0, R1, cur, 0.4), chime(R1 + LAND * SETTLE)],
      draw(g, t) {
        const S = PX.S;
        const d = cur(t);
        // The little commits rush down while the year rewinds.
        amb(g, t, t > R0 && t < R1 ? 60 : -8);
        const a = clamp(t / 0.3);
        fade(g, head, a);
        const land = t > R1 ? 1 + 0.12 * (1 - outBack(clamp((t - R1) / LAND))) : 1;
        scaled(g, dateEl(d), land, (t - 0.15) / 0.3);
        // The year as it was up to the cursor; after it, unlit. The first day blinks once reached.
        g.globalAlpha = a;
        for (let k = 0; k < cells.length; k++) {
          const q = cells[k];
          g.fillStyle = k <= d ? LV[q.lv] : LV[0];
          if (k === d) g.fillStyle = k === firstDoy && t > R1 && Math.floor(t * 2.5) % 2 === 0 ? CREAM : LIME;
          g.fillRect(q.x * S, q.y * S, C * S, C * S);
        }
        g.globalAlpha = 1;
      },
    };
  },
};

/** Draws `el` scaled around its centre. */
function scaled(g: G, el: El, s: number, a = 1) {
  const cx = el.box.x + el.box.w / 2, cy = el.box.y + el.box.h / 2;
  g.save();
  g.translate(cx, cy);
  g.scale(s, s);
  g.translate(-cx, -cy);
  fade(g, el, a);
  g.restore();
}

/** The reading of the first commit: what kind of work opened the year. Null when nothing fits. */
function verdict(c: CommitView): string | null {
  const m = clean(c.message).toLowerCase();
  const type = m.match(/^([a-z]+)(\([^)]*\))?!?:/)?.[1] ?? "";
  if (/^(initial commit|init\b|first commit)/.test(m)) return tr("A new project, first thing.", "Projeto novo logo de cara.");
  if (type === "docs") return tr("You opened the year writing docs. Rare.", "Você abriu o ano escrevendo docs. Raro.");
  if (type === "fix") return tr("First commit of the year, already a fix.", "Primeiro commit do ano e já era fix.");
  if (type === "feat") return tr("Straight into a new feature.", "Direto pra feature nova.");
  if (type === "chore") return tr("First job of the year: chores.", "Primeira tarefa do ano: faxina.");
  if (type === "refactor") return tr("You opened the year rewriting old code.", "Você abriu o ano reescrevendo código velho.");
  if (type === "test") return tr("Tests first. Who are you?", "Teste primeiro. Quem é você?");
  if (+c.time.slice(0, 2) < 5) return tr("You started the year after midnight.", "Você começou o ano depois da meia-noite.");
  return null;
}

/** Centred lines from `top`; returns the elements and the bottom. */
function lines(strs: string[], size: number, color: string, top: number, gap: number, font: "pixel" | "bold" = "pixel") {
  let y = top;
  const els = strs.map((s) => {
    const e = label(s, size, color, { top: y, font });
    y = e.bottom + gap;
    return e;
  });
  return { els, bottom: y - gap };
}

// The reveal (approved 2026-12-02): the rewind's first-day square grows into a terminal window, and git
// prints the year's first commit in it. The window title is the repo's folder.
export const firstCommit: StoryDef = {
  id: "first-commit",
  when: (v) => !!v.x?.first,
  continues: true,
  make({ v }) {
    const c = v.x!.first!;
    const C = 8, GAP = 1, COLS = 31, ROWS = 12;
    const GW = COLS * (C + GAP) - GAP, GH = ROWS * (C + GAP) - GAP;
    const groupH = 16 + 26 + 48 + 34 + GH;
    const top = TOP; // the page's first line, under the header (core TOP)
    const head = label(tr("Rewinding your year.", "Rebobinando seu ano."), 16, CREAM, { top, font: "bold" });
    const dateEl = label(dayLabel(v.year, c.doy), 48, LIME, { top: head.bottom + 26, font: "hero" });
    const GT = head.bottom + 26 + 48 + 34, GL = Math.round((W - GW) / 2);
    const cells: { x: number; y: number; lv: number }[] = [];
    for (let doy = 0; doy < v.levels.length; doy++) {
      const d = new Date(Date.UTC(v.year, 0, 1 + doy));
      if (d.getUTCFullYear() !== v.year) break;
      cells.push({ x: GL + (d.getUTCDate() - 1) * (C + GAP), y: GT + d.getUTCMonth() * (C + GAP), lv: v.levels[doy] ?? 0 });
    }
    const first = cells[c.doy] ?? cells[0];
    // The window.
    const PX0 = 24, PW = W - 2 * PX0, IN = TEXT_EDGE, IW = W - 2 * IN;
    const fit = fitMessage(c.message, IW, [[16, 4], [12, 5]], "bold");
    const msgGap = 10;
    const msgH = fit.lines.length * fit.size + Math.max(0, fit.lines.length - 1) * msgGap;
    const PH = 28 + 20 + 12 + 16 + 12 + (fit.lines.length ? 24 + msgH : 0) + 24;
    const read = verdict(c);
    const readLines = read ? fitMessage(read, MAXW, [[16, 2], [12, 3]]).lines.map((l) => l.replace(/^"|"$/g, "")) : [];
    const readH = readLines.length ? 32 + readLines.length * 16 + (readLines.length - 1) * 10 : 0;
    const PY = TOP; // the page's first line, under the header (core TOP)
    const title = L(cutTo(`~/${c.repo}`, 12, PW - 44 - 16 - 16), 12, MUTED, IN + 44, PY + 9);
    let y = PY + 28 + 20;
    const cmd = L(`$ git log --reverse --since=${v.year}`, 12, MUTED, IN, y);
    y += 12 + 16;
    const date = L(`${c.date}, ${c.time}`, 12, LIME, IN, y);
    y += 12 + 24;
    const msg = fit.lines.map((l, i) => L(l, fit.size, CREAM, IN, y + i * (fit.size + msgGap), "bold"));
    const rd = readLines.length ? lines(readLines, 16, CREAM, PY + PH + 32, 10) : null;
    const Z0 = 0.6, Z1 = 1.4;
    const CMD0 = Z1 + 0.25, CMD_CPS = 40, MSG_CPS = 34, DATE_IN = 0.15, READ_IN = 0.2;
    const typeCmd = typer([cmd], [cmd.letters], CMD0, CMD_CPS);
    const MSG0 = typeCmd.end + 0.4;
    const typeMsg = typer(msg, fit.lines.map((l) => l.length), MSG0, MSG_CPS);
    const amb = ambient(11);
    return {
      end: typeMsg.end + 0.7,
      // The square swells into the window and locks, a tick per typed letter, then the date and the reading.
      cues: [
        riser(Z1, Z1 - Z0, 0.6),
        hit(Z1, "lock"),
        ...ticks(CMD0, typeCmd.end, (t) => Math.floor((t - CMD0) * CMD_CPS), 0.6, { sfx: "key" }),
        text(typeCmd.end + DATE_IN, 3, 0.6),
        ...ticks(MSG0, typeMsg.end, (t) => Math.floor((t - MSG0) * MSG_CPS), 0.6, { sfx: "key" }),
        ...(rd ? [text(typeMsg.end + READ_IN, 4, 0.6)] : []),
      ],
      draw(g, t) {
        const S = PX.S;
        const z = easeIO(clamp((t - Z0) / (Z1 - Z0)));
        amb(g, t, -8);
        const ga = 1 - clamp((t - Z0) / 0.4);
        if (ga > 0) {
          g.globalAlpha = ga;
          head.real(g);
          dateEl.real(g);
          for (let k = 0; k < cells.length; k++) {
            const q = cells[k];
            g.fillStyle = k <= c.doy ? LV[q.lv] : LV[0];
            g.fillRect(q.x * S, q.y * S, C * S, C * S);
          }
          g.globalAlpha = 1;
        }
        // The square grows into the window.
        const x = first.x + (PX0 - first.x) * z, yy = first.y + (PY - first.y) * z;
        const w = C + (PW - C) * z, h = C + (PH - C) * z;
        const blink = t < Z0 && Math.floor(t * 2.5) % 2 === 0;
        g.fillStyle = z > 0 ? RAISED : blink ? CREAM : LIME;
        g.fillRect(x * S, yy * S, w * S, h * S);
        if (z > 0) {
          g.strokeStyle = z < 1 ? LIME : BORDER;
          g.lineWidth = 3 * S;
          g.strokeRect(x * S, yy * S, w * S, h * S);
        }
        if (z >= 1) {
          const ba = clamp((t - Z1) / 0.2);
          g.globalAlpha = ba;
          g.fillStyle = BORDER;
          g.fillRect(PX0 * S, PY * S, PW * S, 28 * S);
          [CREAM, MUTED, LV[2]].forEach((col, i) => {
            g.fillStyle = col;
            g.fillRect((IN + i * 12) * S, (PY + 11) * S, 6 * S, 6 * S);
          });
          title.real(g);
          g.globalAlpha = 1;
        }
        typeCmd.draw(g, t);
        fade(g, date, (t - typeCmd.end - DATE_IN) / 0.25);
        typeMsg.draw(g, t);
        rd?.els.forEach((e, i) => fade(g, e, (t - typeMsg.end - READ_IN - i * 0.1) / 0.3));
      },
    };
  },
};
