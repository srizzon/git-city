import { TOP, CREAM, LIME, MARGIN, MUTED, W, clamp, cutTo, fadeText, fmt, place, textEl, tr, wpx } from "../core";
import type { StoryDef } from "../story";
import { fitLabel } from "./helpers-a";
import { remoteFace } from "./helpers-c";

// Your year inside Git City: the numbers you have, then whoever took your building down.
export const cityLife: StoryDef = {
  id: "city-life",
  when: (v) => {
    const g = v.x?.game;
    return !!g && (g.visited > 0 || g.raids > 0 || g.floors > 0 || g.demolished > 0 || !!g.fellTo);
  },
  make({ v }) {
    const g0 = v.x!.game!;
    const head = fitLabel(tr("Meanwhile, in Git City", "Enquanto isso, na Git City"), [16, 12], MUTED, { top: TOP });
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
