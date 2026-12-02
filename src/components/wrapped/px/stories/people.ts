import { BORDER, CREAM, LIME, MARGIN, MUTED, PX, W, clamp, cutTo, fadeText, fmt, label, outBack, place, textEl, tr, wpx, type El } from "../core";
import type { StoryDef } from "../story";
import { fitLabel } from "./helpers-a";
import { clean, ownFace, panel, remoteFace, stack, wrapLines } from "./helpers-c";

// The people chapter: the stranger who merged your code, the repo that took off, and your
// year inside Git City (with the face of whoever took your building down).

export const stranger: StoryDef = {
  id: "stranger",
  when: (v) => !!v.x?.stranger,
  make({ v, img }) {
    const s = v.x!.stranger!;
    const a = fitLabel(tr("Someone you never met", "Alguém que você nunca viu"), [16, 12], MUTED, { top: 100 });
    const b = fitLabel(tr("said yes to your code.", "disse sim pro seu código."), [16, 12], CREAM, { top: a.bottom + 10 });
    const FACE = 64, fy = b.bottom + 36;
    const me = ownFace(img, W / 2 - FACE - 40, fy, FACE);
    const them = remoteFace(s.byAvatar);
    const boxTop = fy + FACE + 28;
    const title = wrapLines(clean(s.title) || "...", 12, W - 2 * MARGIN - 32, 2);
    const repo = label(cutTo(`${s.repo} · ${fmt(s.stars)} ${tr("stars", "estrelas")}`, 12, W - 2 * MARGIN - 32), 12, MUTED, { top: boxTop + 16 });
    const els = stack(title, 12, CREAM, repo.bottom + 12, 6);
    const boxH = els[els.length - 1].bottom - boxTop + 44;
    const merged = place(textEl(tr("MERGED", "MERGED"), 12, 0, LIME), { cx: W / 2, top: boxTop + boxH - 22 });
    const who = fitLabel(`@${s.by}`, [24, 16, 12], LIME, { bottom: 527 });
    return {
      draw(g, t) {
        const S = PX.S;
        fadeText(g, a, t, 0);
        fadeText(g, b, t, 0.4);
        if (t > 0.8) {
          g.globalAlpha = clamp((t - 0.8) / 0.3);
          me.real(g);
          them(g, W / 2 + 40, fy, FACE);
          // The dotted line between you two fills in.
          const k = clamp((t - 1.1) / 0.6);
          g.fillStyle = MUTED;
          for (let x = W / 2 - 34; x < W / 2 - 34 + 68 * k; x += 8) g.fillRect(x * S, (fy + FACE / 2) * S, 4 * S, 2 * S);
          g.globalAlpha = 1;
        }
        if (t > 1.6) {
          g.globalAlpha = clamp((t - 1.6) / 0.3);
          panel(g, MARGIN, boxTop, W - 2 * MARGIN, boxH, t > 2.6 ? LIME : BORDER);
          repo.real(g);
          els.forEach((e) => e.real(g));
          g.globalAlpha = 1;
        }
        if (t > 2.6) {
          const k = outBack(clamp((t - 2.6) / 0.3));
          g.save();
          g.translate((W / 2) * S, merged.box.y + merged.box.h / 2);
          g.scale(k, k);
          g.translate(-(W / 2) * S, -(merged.box.y + merged.box.h / 2));
          merged.real(g);
          g.restore();
        }
        fadeText(g, who, t, 3.0, 0.4);
      },
    };
  },
};

// The repo that took off: the star count climbs, then the dates that made it.
export const hit: StoryDef = {
  id: "hit",
  when: (v) => !!v.x?.hit,
  make({ v }) {
    const h = v.x!.hit!;
    const head = fitLabel(tr(`${h.born}: you created ${h.repo}.`, `${h.born}: você criou o ${h.repo}.`), [16, 12], MUTED, { top: 100 });
    const NUMTOP = head.bottom + 22;
    const unit = label(tr("stars", "estrelas"), 16, CREAM, { top: NUMTOP + 64 + 12 });
    const rows: El[][] = [];
    let y = unit.bottom + 44;
    const addRow = (date: string, what: string) => {
      const d = place(textEl(date, 12, 0, LIME), { left: MARGIN, top: y });
      const w = place(textEl(cutTo(what, 12, W - 2 * MARGIN - 90), 12, 0, CREAM), { left: MARGIN + 90, top: y });
      rows.push([d, w]);
      y = Math.max(d.bottom, w.bottom) + 22;
    };
    if (h.firstStar) addRow(h.firstStar.date, tr(`@${h.firstStar.login}, the first star`, `@${h.firstStar.login}, a 1ª estrela`));
    if (h.k1) addRow(h.k1, tr("1,000 stars", "1.000 estrelas"));
    addRow(tr("today", "hoje"), tr(`${fmt(h.forks)} forks`, `${fmt(h.forks)} forks`));
    const end = h.forks >= 5 ? fitLabel(tr(`Your code lives in ${fmt(h.forks)} accounts.`, `Seu código mora em ${fmt(h.forks)} contas.`), [16, 12], LIME, { bottom: 527 }) : null;
    const COUNT = 2.2;
    return {
      draw(g, t) {
        fadeText(g, head, t, 0);
        const k = clamp((t - 0.4) / COUNT);
        const n = Math.round(h.stars * (1 - Math.pow(1 - k, 3)));
        if (t > 0.4) {
          const num = place(textEl(fmt(n), 64, 0, LIME), { cx: W / 2, top: NUMTOP });
          // Fit the number on screen when it grows wide.
          if (wpx(num) > W - 2 * MARGIN) label(fmt(n), 48, LIME, { top: NUMTOP + 8 }).real(g);
          else num.real(g);
        }
        fadeText(g, unit, t, 0.6);
        rows.forEach((r, i) => r.forEach((e) => fadeText(g, e, t, 0.6 + COUNT + i * 0.5)));
        if (end) fadeText(g, end, t, 0.8 + COUNT + rows.length * 0.5, 0.4);
      },
    };
  },
};

// Your year inside Git City: the numbers you have, then whoever took your building down.
export const cityLife: StoryDef = {
  id: "city-life",
  when: (v) => {
    const g = v.x?.game;
    return !!g && (g.visited > 0 || g.raids > 0 || g.floors > 0 || g.demolished > 0 || !!g.fellTo);
  },
  make({ v }) {
    const g0 = v.x!.game!;
    const head = fitLabel(tr("Meanwhile, in Git City", "Enquanto isso, na Git City"), [16, 12], MUTED, { top: 100 });
    const res = v.resident ? fitLabel(tr(`Resident #${fmt(v.resident.no)} since ${v.resident.since}`, `Morador #${fmt(v.resident.no)} desde ${v.resident.since}`), [12], CREAM, { top: head.bottom + 12 }) : null;
    // The proudest numbers first.
    const stats: [number, string][] = [
      [g0.demolished, tr("buildings brought down", "prédios derrubados")],
      [g0.floors, tr("floors smashed", "andares quebrados")],
      [g0.raids, g0.raidWins ? tr(`raids, ${fmt(g0.raidWins)} won`, `raids, ${fmt(g0.raidWins)} vencidos`) : tr("raids", "raids")],
      [g0.visited, tr("buildings visited", "prédios visitados")],
      [g0.raided, tr("times you got raided", "vezes que te atacaram")],
    ];
    const shown = stats.filter(([n]) => n > 0).slice(0, g0.fellTo ? 3 : 5);
    let y = (res ?? head).bottom + 34;
    const rows = shown.map(([n, what]) => {
      const num = place(textEl(fmt(n), 24, 0, LIME), { left: MARGIN, top: y });
      const lab = place(textEl(cutTo(what, 12, W - 2 * MARGIN - wpx(num) - 14), 12, 0, CREAM), { left: MARGIN + wpx(num) + 14, cy: y + 12 });
      y = num.bottom + 22;
      return [num, lab];
    });
    const f = g0.fellTo;
    const FACE = 56;
    const fy = Math.max(y + 18, 527 - FACE - 70);
    const face = f ? remoteFace(f.avatarUrl) : null;
    const who = f ? place(textEl(cutTo(`@${f.login}`, 16, W - 2 * MARGIN - FACE - 14), 16, 0, LIME), { left: MARGIN + FACE + 14, top: fy + 6 }) : null;
    const did = f ? place(textEl(tr("took your building down.", "derrubou seu prédio."), 12, 0, CREAM), { left: MARGIN + FACE + 14, top: fy + 32 }) : null;
    const dare = f ? fitLabel(tr("Payback?", "Vai deixar barato?"), [16, 12], CREAM, { bottom: 527 }) : null;
    const FAT = 0.6 + rows.length * 0.4 + 0.4;
    return {
      draw(g, t) {
        fadeText(g, head, t, 0);
        if (res) fadeText(g, res, t, 0.3);
        rows.forEach((r, i) => r.forEach((e) => fadeText(g, e, t, 0.6 + i * 0.4)));
        if (f && face && who && did && dare) {
          if (t > FAT) {
            g.globalAlpha = clamp((t - FAT) / 0.3);
            face(g, MARGIN, fy, FACE);
            g.globalAlpha = 1;
          }
          fadeText(g, who, t, FAT + 0.2);
          fadeText(g, did, t, FAT + 0.4);
          fadeText(g, dare, t, FAT + 1.0, 0.4);
        }
      },
    };
  },
};
