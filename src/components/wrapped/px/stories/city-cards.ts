import { BORDER, CREAM, MUTED, TEXT_EDGE, W, cutTo, fmt, mix, rnd, setSeed, tr } from "../core";
import { foot, type Card } from "../cards";
import type { View } from "../view";
import { MAXW, RIGHT, cardLabel, face, fitIn, framedFace, rect, text, widthOf } from "./card-kit";

// #30 City life's share cards. Why people post it: Git City is a game, and game posts are brags or
// call-outs. The best card names whoever took the dev's building down (a dare they'll answer); the
// rest are the season's numbers in game shapes: rubble, a high-score table, a fight record.

type Game = NonNullable<NonNullable<View["x"]>["game"]>;
const INK = "#0d0d0f";
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

// ─── 1. Wanted: the dev who brought the building down, on a poster ───────────────────

function wantedCard(f: NonNullable<Game["fellTo"]>): Card {
  const fc = face(f.avatarUrl);
  return {
    id: "city-wanted",
    get name() {
      return tr("Wanted", "Procurado");
    },
    ready: fc.ready,
    draw(g, { acc }) {
      const L = cardLabel(tr("I have a score to settle", "Tenho contas a acertar"), acc);
      L.draw(g);
      const PX0 = TEXT_EDGE + 16, PW = MAXW - 32, PY = L.bottom + 32, PH = 488 - PY;
      const PAPER = "#d9c49a", EDGE = "#b8a274";
      rect(g, PX0, PY, PW, PH, PAPER);
      // Worn edges and four pins.
      rect(g, PX0, PY, PW, 4, EDGE);
      rect(g, PX0, PY + PH - 4, PW, 4, EDGE);
      rect(g, PX0, PY, 4, PH, EDGE);
      rect(g, PX0 + PW - 4, PY, 4, PH, EDGE);
      for (const [x, y] of [[PX0 + 10, PY + 10], [PX0 + PW - 16, PY + 10]]) rect(g, x, y, 6, 6, "#7a2e22");
      const w = tr("WANTED", "PROCURADO");
      const t = text(w, fitIn(w, PW - 40, [40, 32, 24], "hero"), INK, { top: PY + 24 }, "hero");
      t.draw(g);
      const FS = 128;
      framedFace(g, fc.img, W / 2 - FS / 2, t.bottom + 24, FS, INK, 4, 24);
      const h = `@${f.login}`;
      const hs = fitIn(h, PW - 40, [16, 12], "bold");
      const hl = text(cutTo(h, hs, PW - 40, "bold"), hs, INK, { top: t.bottom + 24 + FS + 24 }, "bold");
      hl.draw(g);
      const why = tr("for bringing my building down", "por derrubar meu prédio");
      const wl = text(why, fitIn(why, PW - 40, [12, 8]), mix(INK, PAPER, 0.25), { top: hl.bottom + 12 }, "pixel");
      wl.draw(g);
      rect(g, PX0 + 24, wl.bottom + 16, PW - 48, 2, mix(INK, PAPER, 0.5));
      const rw = tr("REWARD: A REMATCH", "RECOMPENSA: REVANCHE");
      text(rw, fitIn(rw, PW - 40, [12, 8], "bold"), "#9a3424", { top: wl.bottom + 32 }, "bold").draw(g);
      foot(g, acc);
    },
  };
}

// ─── 2. Rubble: the buildings (or floors) brought down, as a pile with one stump standing ───

function rubbleCard(gm: Game): Card {
  const down = gm.demolished > 0;
  return {
    id: "city-rubble",
    get name() {
      return tr("Rubble", "Entulho");
    },
    draw(g, { acc }) {
      const n = down ? gm.demolished : gm.floors;
      const L = cardLabel(tr("My year in Git City", "Meu ano na Git City"), acc);
      L.draw(g);
      const ns = fitIn(fmt(n), MAXW, [96, 88, 72], "hero");
      const big = text(fmt(n), ns, CREAM, { top: L.bottom + 32 }, "hero");
      big.draw(g);
      const u = down ? plural(n, tr("building brought down", "prédio derrubado"), tr("buildings brought down", "prédios derrubados")) : plural(n, tr("floor smashed", "andar quebrado"), tr("floors smashed", "andares quebrados"));
      const ul = text(u, fitIn(u, MAXW, [16, 12], "bold"), acc, { top: big.bottom + 16 }, "bold");
      ul.draw(g);
      const by = text(tr("by me, in other devs' towns", "por mim, nas cidades dos outros"), 12, CREAM, { top: ul.bottom + 12 });
      by.draw(g);
      // The pile: a broken stump with jagged top and a mound of blocks around its foot.
      const GR = 456;
      setSeed(5);
      const SX = W / 2 - 36, SW = 72, SH = Math.min(168, GR - by.bottom - 40);
      for (let x = 0; x < SW; x += 4) {
        const h = SH - Math.round(rnd() * 32) - (x > SW / 2 ? 20 : 0);
        rect(g, SX + x, GR - h, 4, h, "#24242b");
      }
      for (let wy = GR - SH + 40; wy < GR - 12; wy += 14) for (let wx = SX + 8; wx < SX + SW - 8; wx += 14) rect(g, wx, wy, 6, 8, rnd() < 0.3 ? mix(acc, INK, 0.3) : "#3a3a44");
      // The mound: 8-unit blocks stacked up to a hill's profile, a few still lit in the accent.
      const greys = ["#3a3a44", "#4a4a54", "#2c2c34", "#5a5a64"];
      for (let x = -144; x < 144; x += 8) {
        const k = x / 144;
        const top = Math.round((52 * (1 - k * k) + rnd() * 12) / 8) * 8;
        for (let y = 8; y <= top; y += 8) rect(g, W / 2 + x, GR - y, 8, 8, rnd() < 0.06 ? acc : greys[Math.floor(rnd() * greys.length)]);
        if (rnd() < 0.3) rect(g, W / 2 + x + 2, GR - top - 4, 4, 4, greys[0]);
      }
      rect(g, -100, GR, W + 200, 2, BORDER);
      foot(g, acc);
    },
  };
}

// ─── 3. High scores: every number of the season on an arcade table ───────────────────

function scoresCard(gm: Game): Card {
  return {
    id: "city-scores",
    get name() {
      return tr("High scores", "Recordes");
    },
    draw(g, { v, acc }) {
      const L = cardLabel(tr(`My ${v.year} in Git City`, `Minha temporada na Git City`), acc);
      L.draw(g);
      const rows: [string, number][] = (
        [
          [tr("BUILDINGS DOWN", "PRÉDIOS DERRUBADOS"), gm.demolished],
          [tr("FLOORS SMASHED", "ANDARES QUEBRADOS"), gm.floors],
          [tr("RAIDS WON", "RAIDS VENCIDOS"), gm.raidWins],
          [tr("RAIDS", "RAIDS"), gm.raids],
          [tr("BUILDINGS VISITED", "PRÉDIOS VISITADOS"), gm.visited],
          [tr("TIMES RAIDED", "ATAQUES SOFRIDOS"), gm.raided],
        ] as [string, number][]
      ).filter(([, n]) => n > 0);
      const RH = 40;
      const blockH = 24 + 24 + rows.length * RH - 28;
      const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
      const hs = text(tr("HIGH SCORES", "RECORDES"), 24, CREAM, { top: y0 }, "hero");
      hs.draw(g);
      rows.forEach(([name, n], i) => {
        const y = y0 + 48 + i * RH;
        const c = i === 0 ? acc : CREAM;
        const rk = text(`${i + 1}.`, 12, MUTED, { top: y, left: TEXT_EDGE }, "bold");
        rk.draw(g);
        const nv = text(fmt(n), 16, c, { top: y - 2, right: RIGHT }, "bold");
        nv.draw(g);
        const nm = text(cutTo(name, 12, nv.left - TEXT_EDGE - 40, "bold"), 12, c, { top: y, left: TEXT_EDGE + 28 }, "bold");
        nm.draw(g);
        for (let x = nm.right + 8; x < nv.left - 8; x += 6) rect(g, x, y + 8, 2, 2, "#4a4a54");
      });
      foot(g, acc);
    },
  };
}

// ─── 4. Raids: one building per raid, the won ones standing and lit, the lost ones rubble ──

function recordCard(gm: Game): Card {
  return {
    id: "city-record",
    get name() {
      return tr("Raids", "Raids");
    },
    draw(g, { acc }) {
      const L = cardLabel(tr("My raids this year", "Meus raids do ano"), acc);
      L.draw(g);
      const big = gm.raids ? tr(`${fmt(gm.raidWins)} of ${fmt(gm.raids)}`, `${fmt(gm.raidWins)} de ${fmt(gm.raids)}`) : "0";
      const h = text(big, fitIn(big, MAXW, [72, 56, 48], "hero"), CREAM, { top: L.bottom + 32 }, "hero");
      h.draw(g);
      const c = text(gm.raids ? tr("raids won", "raids vencidos") : tr("raids", "raids"), 12, acc, { top: h.bottom + 16 }, "bold");
      c.draw(g);
      // Up to 10 buildings; the won share stands lit, the rest is rubble.
      const n = Math.max(1, Math.min(10, gm.raids));
      const won = gm.raids ? Math.round((n * gm.raidWins) / gm.raids) : n;
      const GR = 420, gap = 8, bw = Math.min(56, Math.floor((MAXW - (n - 1) * gap) / n));
      const x0 = W / 2 - (n * bw + (n - 1) * gap) / 2, HMAX = GR - (c.bottom + 40);
      setSeed(5);
      for (let i = 0; i < n; i++) {
        const x = x0 + i * (bw + gap), hh = Math.round(HMAX * (0.55 + rnd() * 0.45));
        if (i < won) {
          rect(g, x, GR - hh, bw, hh, "#1c1c22");
          for (let y = GR - hh + 8; y < GR - 8; y += 12) for (let xx = x + 6; xx + 6 <= x + bw - 6; xx += 10) rect(g, xx, y, 6, 6, rnd() < 0.75 ? acc : mix(acc, INK, 0.6));
        } else {
          // Rubble: a low pile of grey blocks and a broken stump.
          const sh = Math.round(hh * 0.35);
          rect(g, x + 6, GR - sh, bw - 18, sh, "#24242b");
          for (let k = 0; k < bw - 18; k += 6) rect(g, x + 6 + k, GR - sh - 4 - Math.round(rnd() * 10), 6, 6, "#24242b");
          for (let k = 0; k < bw; k += 4) {
            const ph = 8 + Math.round(rnd() * 22 * (1 - Math.abs(k - bw / 2) / bw));
            rect(g, x + k, GR - ph, 4, ph, rnd() < 0.5 ? "#4a4a54" : "#3a3a44");
          }
        }
      }
      rect(g, TEXT_EDGE, GR, MAXW, 2, BORDER);
      const tail = gm.raids === 0 ? tr("Peace and love.", "Paz e amor.") : gm.raided > 0 ? tr(`and I got raided ${fmt(gm.raided)} ${plural(gm.raided, "time", "times")}`, `e me atacaram ${fmt(gm.raided)} ${plural(gm.raided, "vez", "vezes")}`) : null;
      if (tail) text(tail, 12, CREAM, { top: GR + 20 }, "bold").draw(g);
      foot(g, acc);
    },
  };
}

// ─── 5. Resident: the dev's number in the city, the day they moved in ───────────────

function residentCard(r: { no: number; since: string }): Card {
  return {
    id: "city-resident",
    get name() {
      return tr("Resident", "Morador");
    },
    draw(g, { acc }) {
      const L = cardLabel(tr("My place in Git City", "Meu lugar na Git City"), acc);
      L.draw(g);
      const num = `#${fmt(r.no)}`;
      const ns = fitIn(num, MAXW, [128, 96, 72, 56], "hero");
      const m = text(num, ns, CREAM, { top: 0 }, "hero");
      const blockH = m.bottom - m.top + 18 + 24 + 18 + 12;
      const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
      const p = text(num, ns, CREAM, { top: y0 - m.top }, "hero");
      p.draw(g);
      const w = text(tr("RESIDENT", "MORADOR"), 24, acc, { top: p.bottom + 18 }, "bold");
      w.draw(g);
      text(tr(`of Git City since ${r.since}`, `da Git City desde ${r.since}`), 12, CREAM, { top: w.bottom + 18 }).draw(g);
      foot(g, acc);
    },
  };
}

// ─── 6. Visited: one square per building the dev went to see ────────────────────────

function visitedCard(gm: Game): Card {
  return {
    id: "city-visited",
    get name() {
      return tr("Visits", "Visitas");
    },
    draw(g, { acc }) {
      const n = gm.visited;
      const L = cardLabel(tr("My walks in Git City", "Meus rolês na Git City"), acc, { left: TEXT_EDGE });
      L.draw(g);
      const shown = Math.min(n, 50), C = 20, G = 8, rows = Math.ceil(shown / 10);
      const noun = plural(n, tr("BUILDING", "PRÉDIO"), tr("BUILDINGS", "PRÉDIOS"));
      const ns = fitIn(fmt(n), MAXW - widthOf(noun, 24, "bold") - 12, [96, 72, 56], "hero");
      const m = text(fmt(n), ns, CREAM, { top: 0, left: 0 }, "hero");
      const blockH = m.bottom - m.top + 16 + 12 + 40 + rows * (C + G) - G;
      const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
      const t = text(fmt(n), ns, CREAM, { top: y0 - m.top, left: TEXT_EDGE }, "hero");
      t.draw(g);
      text(noun, 24, acc, { top: t.bottom - 19, left: t.right + 12 }, "bold").draw(g);
      const c = text(tr("of other devs I went to see", "de outros devs que eu fui ver"), 12, CREAM, { top: t.bottom + 16, left: TEXT_EDGE });
      c.draw(g);
      for (let i = 0; i < shown; i++) rect(g, TEXT_EDGE + (i % 10) * (C + G), c.bottom + 40 + Math.floor(i / 10) * (C + G), C, C, acc);
      foot(g, acc);
    },
  };
}

export const cityCards = (v: View): Card[] => {
  const gm = v.x?.game;
  if (!gm) return [];
  const any = gm.visited > 0 || gm.raids > 0 || gm.floors > 0 || gm.demolished > 0 || !!gm.fellTo;
  if (!any) return [];
  const out: Card[] = [
    ...(gm.fellTo ? [wantedCard(gm.fellTo)] : []),
    ...(gm.demolished > 0 || gm.floors > 0 ? [rubbleCard(gm)] : []),
    scoresCard(gm),
    recordCard(gm),
  ];
  // At least four: the dev's resident number, then the buildings they visited.
  if (out.length < 4 && v.resident) out.push(residentCard(v.resident));
  if (out.length < 4 && gm.visited > 0) out.push(visitedCard(gm));
  return out;
};
