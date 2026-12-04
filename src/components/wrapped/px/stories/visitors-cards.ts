import { BORDER, CREAM, TEXT_EDGE, W, cutTo, fmt, mix, tr } from "../core";
import { foot, type Card } from "../cards";
import type { View } from "../view";
import { MAXW, RIGHT, cardLabel, face, fitIn, framedFace, rect, text } from "./card-kit";

// #22 Visitors' share cards. Why people post it: other devs came to see their building, which is
// social proof, and the biggest fan is someone to tag. Faces and @handles lead; the count backs them.

type Vis = NonNullable<NonNullable<View["x"]>["game"]>["visitors"];
const INK = "#0d0d0f";
const devs = (n: number) => (n === 1 ? "dev" : "devs");
const daysWord = (n: number) => (n === 1 ? tr("day", "dia") : tr("days", "dias"));

// ─── 1. Windows: the dev's building, one lit window per visitor, faces in the first ones ──

function windowsCard(vis: Vis): Card {
  const shown = vis.faces.slice(0, 40);
  const fs = shown.map((r) => face(r.avatarUrl));
  return {
    id: "visitors-windows",
    get name() {
      return tr("Windows", "Janelas");
    },
    ready: Promise.all(fs.map((f) => f.ready)),
    draw(g, { acc }) {
      const L = cardLabel(tr("Who came to see my building", "Quem veio ver meu prédio"), acc);
      L.draw(g);
      const h = text(fmt(vis.n), fitIn(fmt(vis.n), MAXW, [72, 56, 48], "hero"), CREAM, { top: L.bottom + 32 }, "hero");
      h.draw(g);
      const c = text(tr(`${devs(vis.n)} came to see my building`, `${devs(vis.n)} vieram ver meu prédio`), 12, acc, { top: h.bottom + 16 }, "bold");
      c.draw(g);
      // The building: one window per visitor (capped), the biggest window size that fits.
      const GR = 456, top = c.bottom + 32, BW = 232, m = Math.min(vis.n, 600);
      const fit = [28, 24, 20, 16, 12, 8, 6, 4].find((cs) => {
        const cols = Math.floor((BW - 16) / (cs + 4));
        return Math.ceil(m / cols) * (cs + 4) + 16 <= GR - top - 32;
      }) ?? 4;
      const cols = Math.floor((BW - 16) / (fit + 4)), rows = Math.ceil(m / cols);
      const BH = rows * (fit + 4) + 16 + 32, BX = W / 2 - BW / 2;
      rect(g, BX, GR - BH, BW, BH, "#1c1c22");
      rect(g, BX + BW / 2 - 4, GR - BH - 12, 8, 12, "#2a2a32");
      const ix = BX + Math.round((BW - cols * (fit + 4) + 4) / 2);
      for (let i = 0; i < m; i++) {
        const x = ix + (i % cols) * (fit + 4), y = GR - BH + 12 + Math.floor(i / cols) * (fit + 4);
        if (i < fs.length && fit >= 12) framedFace(g, fs[i].img, x, y, fit, i === 0 ? acc : "#2a2a32", i === 0 ? 2 : 1, 12);
        else rect(g, x, y, fit, fit, i < fs.length ? acc : mix(acc, INK, 0.45));
      }
      rect(g, W / 2 - 12, GR - 28, 24, 28, "#f2e2a8");
      rect(g, TEXT_EDGE, GR, MAXW, 2, BORDER);
      foot(g, acc);
    },
  };
}

// ─── 2. Podium: the three who came most, bars as tall as the days they came ──────────

function podiumCard(vis: Vis): Card {
  const top = vis.faces.slice(0, 3);
  const fs = top.map((r) => face(r.avatarUrl));
  return {
    id: "visitors-podium",
    get name() {
      return tr("Podium", "Pódio");
    },
    ready: Promise.all(fs.map((f) => f.ready)),
    draw(g, { acc }) {
      const L = cardLabel(tr("Who visited me most", "Quem mais me visitou"), acc);
      L.draw(g);
      // Second, first, third, left to right; heights by days, the face standing on each bar.
      const order = top.length === 3 ? [1, 0, 2] : top.length === 2 ? [1, 0] : [0];
      const CW = 84, gap = 16, total = order.length * CW + (order.length - 1) * gap;
      const GR = 420, HMAX = 176, FS = 64, max = top[0].days;
      order.forEach((k, col) => {
        const r = top[k], x = W / 2 - total / 2 + col * (CW + gap);
        const bh = Math.max(48, Math.round((HMAX * r.days) / max));
        rect(g, x, GR - bh, CW, bh, k === 0 ? acc : mix(acc, INK, 0.55));
        text(String(k + 1), 32, INK, { top: GR - bh + 12, cx: x + CW / 2 }, "hero").draw(g);
        framedFace(g, fs[k].img, x + (CW - FS) / 2, GR - bh - FS - 12, FS, k === 0 ? acc : "#2a2a32", 3, 24);
        const lg = `@${r.login}`;
        text(cutTo(lg, 12, CW, "bold"), 12, CREAM, { top: GR + 16, cx: x + CW / 2 }, "bold").draw(g);
        text(`${fmt(r.days)} ${daysWord(r.days)}`, 12, acc, { top: GR + 36, cx: x + CW / 2 }, "bold").draw(g);
      });
      foot(g, acc);
    },
  };
}

// ─── 3. Regulars: the top visitors, each with a bar as long as the days they came ────

function regularsCard(vis: Vis): Card {
  const rows = vis.faces.slice(0, 6);
  const fs = rows.map((r) => face(r.avatarUrl));
  return {
    id: "visitors-regulars",
    get name() {
      return tr("Regulars", "Frequentes");
    },
    ready: Promise.all(fs.map((f) => f.ready)),
    draw(g, { acc }) {
      const L = cardLabel(tr("My regulars", "Meus visitantes fiéis"), acc);
      L.draw(g);
      const RH = 52, blockH = rows.length * RH - 20;
      const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
      const max = rows[0].days, FS = 28, BX = TEXT_EDGE + FS + 12, BWMAX = RIGHT - BX;
      rows.forEach((r, i) => {
        const y = y0 + i * RH;
        framedFace(g, fs[i].img, TEXT_EDGE, y, FS, i === 0 ? acc : "#2a2a32", 1, 16);
        const d = `${fmt(r.days)} ${daysWord(r.days)}`;
        const dl = text(d, 12, i === 0 ? acc : CREAM, { top: y, right: RIGHT }, "bold");
        dl.draw(g);
        text(cutTo(`@${r.login}`, 12, dl.left - BX - 12, "bold"), 12, CREAM, { top: y, left: BX }, "bold").draw(g);
        rect(g, BX, y + 20, BWMAX, 6, "#24242b");
        rect(g, BX, y + 20, Math.max(6, Math.round((BWMAX * r.days) / max)), 6, i === 0 ? acc : mix(acc, INK, 0.45));
      });
      foot(g, acc);
    },
  };
}

// ─── 4. Hit counter: the 90s web counter, the dev's visitors on its digit wheels ─────

function counterCard(vis: Vis): Card {
  return {
    id: "visitors-counter",
    get name() {
      return tr("Counter", "Contador");
    },
    draw(g, { acc }) {
      const L = cardLabel(tr("My building's visitors", "Visitas no meu prédio"), acc);
      L.draw(g);
      const digits = String(vis.n).padStart(6, "0").slice(-7);
      const DW = Math.floor((MAXW - 24 - (digits.length - 1) * 6) / digits.length), DH = Math.round(DW * 1.5);
      const blockH = 24 + 24 + DH + 24 + 12;
      const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
      const top = tr("VISITORS", "VISITANTES");
      text(top, fitIn(top, MAXW, [16, 12], "bold"), CREAM, { top: y0 }, "bold").draw(g);
      // The wheels: a bevelled plate, each digit on its own black wheel with a split line.
      const PY = y0 + 40;
      rect(g, TEXT_EDGE, PY - 12, MAXW, DH + 24, "#3a3a44");
      rect(g, TEXT_EDGE + 2, PY - 10, MAXW - 4, 2, "#5a5a64");
      [...digits].forEach((d, i) => {
        const x = TEXT_EDGE + 12 + i * (DW + 6);
        rect(g, x, PY, DW, DH, INK);
        const lead = i < digits.length - String(vis.n).length;
        const ds = fitIn(d, DW - 8, [56, 48, 40, 32, 24], "hero");
        text(d, ds, lead ? "#4a4a54" : CREAM, { top: PY + DH / 2 - Math.round(ds * 0.4), cx: x + DW / 2 }, "hero").draw(g);
        // The wheel's shading and split.
        rect(g, x, PY + DH / 2 - 1, DW, 2, "#1e1e24");
        rect(g, x, PY, DW, 4, "#1a1a20");
      });
      const c = text(tr(`${devs(vis.n)} came to see my building`, `${devs(vis.n)} vieram ver meu prédio`), 12, acc, { top: PY + DH + 36 }, "bold");
      c.draw(g);
      foot(g, acc);
    },
  };
}

export const visitorsCards = (v: View): Card[] => {
  const vis = v.x?.game?.visitors;
  if (!vis || vis.n < 1) return [];
  const has = vis.faces.length > 0;
  return [windowsCard(vis), ...(has ? [podiumCard(vis), regularsCard(vis)] : []), counterCard(vis)];
};
