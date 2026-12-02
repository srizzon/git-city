import { BORDER, CREAM, H, LIME, MARGIN, MUTED, PX, W, clamp, cutTo, easeIO, fadeText, fmt, label, outCubic, place, textEl, tr, wpx, type El } from "../core";
import { car, drawTower, dust, exhaust, makeTower, neon, sparks, street } from "../scene";
import type { StoryDef } from "../story";
import { fitLabel } from "./helpers-a";
import { clean, ownFace, panel, remoteFace, stack, wrapLines } from "./helpers-c";

// The people chapter: the stranger who merged your code, the repo that took off, and your
// year inside Git City (with the face of whoever took your building down).

const ST_GROUND = 520;

/**
 * The stranger's yes, as a delivery: your tower and the repo's tower rise; a car leaves your
 * door with the PR on its roof, drives to theirs, the gate lifts, the car goes in, and their
 * tower lights up floor by floor while MERGED flickers on.
 */
export const stranger: StoryDef = {
  id: "stranger",
  when: (v) => !!v.x?.stranger,
  make({ v, img }) {
    const s = v.x!.stranger!;
    const a = fitLabel(tr("Someone you never met", "Alguém que você nunca viu"), [16, 12], MUTED, { top: 96 });
    const b = fitLabel(tr("said yes to your code.", "disse sim pro seu código."), [16, 12], CREAM, { top: a.bottom + 10 });
    const title = stack(wrapLines(`"${clean(s.title) || "..."}"`, 12, W - 2 * MARGIN, 2), 12, MUTED, b.bottom + 16, 6);
    const G0 = ST_GROUND;
    const mine = makeTower(34, 76, 150, 41);
    const theirH = Math.round(Math.min(280, 170 + Math.log10(Math.max(10, s.stars)) * 22));
    const theirs = makeTower(W - 34 - 116, 116, theirH, 42);
    const roofMine = G0 - mine.h, roofTheirs = G0 - theirs.h;
    const FACE = 34;
    const face = ownFace(img, mine.x + (mine.w - FACE) / 2, roofMine - FACE - 12, FACE);
    // The repo's sign on its roof.
    const signW = theirs.w + 24, signX = theirs.x - 12;
    const rn = place(textEl(cutTo(s.repo, 12, signW - 16), 12, 0, CREAM), { cx: signX + signW / 2, top: roofTheirs - 48 });
    const rs = place(textEl(`${fmt(s.stars)} ${tr("stars", "estrelas")}`, 8, 0, MUTED), { cx: signX + signW / 2, top: rn.bottom + 6 });
    const signTop = roofTheirs - 58, signH = rs.bottom + 8 - signTop;
    const merged = place(textEl("MERGED", 12, 0, LIME), { cx: theirs.x + theirs.w / 2, bottom: G0 - 28 });
    const DOOR_W = 22, doorX = theirs.x + (theirs.w - DOOR_W) / 2;
    const them = remoteFace(s.byAvatar);
    const who = textEl(`@${s.by}`, 16, 0, LIME);
    const did = textEl(tr("merged it", "aprovou"), 12, 0, CREAM);
    const rowW = 28 + 10 + wpx(who) + 10 + wpx(did);
    const rx = (W - rowW) / 2, ry = G0 + 52;
    const whoP = place(who, { left: rx + 38, cy: ry + 14 });
    const didP = place(did, { left: rx + 38 + wpx(who) + 10, cy: ry + 14 });
    const zap = sparks(5, [{ x: theirs.x + theirs.w / 2, y: G0 - 34 }, { x: theirs.x, y: roofTheirs }, { x: theirs.x + theirs.w, y: roofTheirs }]);
    // Timeline.
    const RISE = 0.3, GO = 1.5, ARRIVE = 3.0, OPEN = 3.2, IN = 3.6, LIGHT = 4.0;
    const carX = (t: number) => {
      const x0 = mine.x + mine.w / 2 - 17, x1 = doorX - 40, x2 = doorX + 2;
      if (t < GO) return x0;
      if (t < ARRIVE) return x0 + (x1 - x0) * easeIO((t - GO) / (ARRIVE - GO));
      if (t < IN) return x1;
      return x1 + (x2 - x1) * clamp((t - IN) / 0.4);
    };
    return {
      draw(g, t) {
        const S = PX.S;
        fadeText(g, a, t, 0);
        fadeText(g, b, t, 0.3);
        title.forEach((e) => fadeText(g, e, t, 0.6));
        const k1 = outCubic(clamp((t - RISE) / 0.5)), k2 = outCubic(clamp((t - RISE - 0.2) / 0.6));
        // Towers grow from the street.
        g.save();
        g.beginPath();
        g.rect(0, 0, W * S, G0 * S);
        g.clip();
        g.translate(0, mine.h * (1 - k1) * S);
        drawTower(g, mine, G0, t, { lit: 1 });
        if (k1 >= 1) face.real(g);
        g.restore();
        g.save();
        g.beginPath();
        g.rect(0, 0, W * S, G0 * S);
        g.clip();
        g.translate(0, theirs.h * (1 - k2) * S);
        const lit = clamp((t - LIGHT) / 0.8);
        drawTower(g, theirs, G0, t, { lit: Math.max(0.0001, lit), blink: lit >= 1 });
        g.fillStyle = "#0d0d0f";
        g.fillRect(doorX * S, (G0 - 18) * S, DOOR_W * S, 18 * S);
        // The gate lifts.
        const up = clamp((t - OPEN) / 0.35) * 18;
        g.fillStyle = BORDER;
        for (let y = 0; y < 18 - up; y += 4) g.fillRect(doorX * S, (G0 - 18 + y) * S, DOOR_W * S, 2 * S);
        if (k2 >= 1) {
          const n = neon(t - LIGHT);
          panel(g, signX, signTop, signW, signH, n > 0.5 ? LIME : BORDER);
          g.fillStyle = BORDER;
          g.fillRect((theirs.x + theirs.w / 2 - 2) * S, (signTop + signH) * S, 4 * S, (roofTheirs - signTop - signH) * S);
          rn.real(g);
          rs.real(g);
        }
        g.restore();
        dust(g, mine.x, mine.w, G0, t - RISE - 0.5);
        dust(g, theirs.x, theirs.w, G0, t - RISE - 0.8);
        street(g, G0);
        // The car with the PR on its roof; it vanishes through the gate.
        if (t >= GO - 0.2 && t < IN + 0.4) {
          const x = carX(t);
          g.save();
          g.beginPath();
          g.rect(0, 0, (doorX + (t > IN ? DOOR_W : 999)) * S, H * S);
          g.clip();
          if (t > GO && t < ARRIVE) exhaust(g, x, G0, t);
          car(g, x, G0, t > GO && t < ARRIVE ? t : 0, { cargo: true });
          g.restore();
        }
        if (t > LIGHT) {
          const n = neon(t - LIGHT - 0.1);
          if (n > 0.5) merged.real(g);
        }
        zap(g, t - LIGHT);
        if (t > LIGHT + 0.6) {
          g.globalAlpha = clamp((t - LIGHT - 0.6) / 0.3);
          them(g, rx, ry, 28);
          whoP.real(g);
          didP.real(g);
          g.globalAlpha = 1;
        }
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
