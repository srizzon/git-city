import { CREAM, RAISED, TEXT_EDGE, W, cutTo, fmt, mix, tr } from "../core";
import { foot, type Card } from "../cards";
import type { View } from "../view";
import { MAXW, cardLabel, fitIn, rect, text, widthOf } from "./card-kit";
import { rankFromLevel, xpForLevel } from "@/lib/xp";

// #26 Level's share cards. Why people post it: a rank title is a game brag ("I'm a Tech Lead in Git
// City") and a level-up is the moment every RPG makes you screenshot. Every card leads with the title.

type Xp = NonNullable<NonNullable<View["x"]>["game"]>["xp"];
const INK = "#0d0d0f";

// ─── 1. Level up: the jump from Jan 1 to now, the new title in a banner ─────────────

function upCard(x: Xp): Card {
  return {
    id: "level-up",
    get name() {
      return tr("Level up", "Subiu de nível");
    },
    draw(g, { v, acc }) {
      const L = cardLabel(tr(`My ${v.year} in Git City`, `Meu ${v.year} na Git City`), acc);
      L.draw(g);
      const up = x.level > x.levelJan;
      const r = rankFromLevel(x.level);
      const from = String(x.levelJan), to = String(x.level);
      // "1 > 4": the old level dim, an arrow drawn in blocks, the new one big.
      const AW = up ? 40 : 0, gap = up ? 16 : 0;
      // The biggest pair of sizes (new, old) that keeps "old > new" inside the grid.
      const [NS, OS] = ([[96, 56], [80, 48], [64, 40], [56, 32]] as const).find(([n, o]) => (up ? widthOf(from, o, "hero") : 0) + 2 * gap + AW + widthOf(to, n, "hero") <= MAXW) ?? [56, 32];
      const fw = up ? widthOf(from, OS, "hero") : 0, tw = widthOf(to, NS, "hero");
      const total = fw + gap + AW + gap + tw;
      const blockH = 24 + 32 + Math.round(NS * 0.8) + 40 + 64 + 24 + 12;
      const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
      const head = up ? tr("LEVEL UP", "SUBI DE NÍVEL") : tr("LEVEL", "NÍVEL");
      const h = text(head, 24, acc, { top: y0 }, "hero");
      h.draw(g);
      const NT = h.bottom + 32;
      const x0 = W / 2 - total / 2;
      const big = text(to, NS, CREAM, { top: NT, left: x0 + fw + gap + AW + gap }, "hero");
      if (up) {
        const sm = text(from, OS, "#4a4a54", { top: big.bottom - Math.round(OS * 0.8), left: x0 }, "hero");
        sm.draw(g);
        const ay = big.bottom - Math.round(OS * 0.4);
        rect(g, x0 + fw + gap, ay - 4, AW - 12, 8, acc);
        for (let k = 0; k < 4; k++) rect(g, x0 + fw + gap + AW - 16 + k * 4, ay - 12 + k * 4, 4, 24 - k * 8, acc);
      }
      big.draw(g);
      // The banner: the rank title on a ribbon in the accent with notched tails.
      const title = r.title.toUpperCase();
      const ts = fitIn(title, MAXW - 64, [24, 20, 16], "bold");
      const BW = Math.min(MAXW - 32, widthOf(title, ts, "bold") + 48), BY = big.bottom + 40, BH = 48;
      rect(g, W / 2 - BW / 2 - 24, BY + 12, 24, BH - 12, mix(acc, INK, 0.4));
      rect(g, W / 2 + BW / 2, BY + 12, 24, BH - 12, mix(acc, INK, 0.4));
      rect(g, W / 2 - BW / 2 - 24, BY + 24, 8, 12, INK);
      rect(g, W / 2 + BW / 2 + 16, BY + 24, 8, 12, INK);
      rect(g, W / 2 - BW / 2, BY, BW, BH, acc);
      text(title, ts, INK, { top: BY + BH / 2 - Math.round(ts * 0.4) }, "bold").draw(g);
      const sub = up ? tr(`was ${rankFromLevel(x.levelJan).title} on Jan 1`, `era ${rankFromLevel(x.levelJan).title} em 1º de janeiro`) : tr(`${fmt(x.year)} XP this year`, `${fmt(x.year)} XP este ano`);
      text(sub, fitIn(sub, MAXW, [12], "bold"), CREAM, { top: BY + BH + 24 }, "bold").draw(g);
      foot(g, acc);
    },
  };
}

// ─── 2. XP: the dev's XP huge, the bar to the next level under it ──────────────────

function xpCard(x: Xp): Card {
  return {
    id: "level-xp",
    get name() {
      return "XP";
    },
    draw(g, { acc }) {
      const L = cardLabel(tr("My XP in Git City", "Meu XP na Git City"), acc);
      L.draw(g);
      const lo = xpForLevel(x.level), hi = xpForLevel(x.level + 1);
      const k = Math.max(0, Math.min(1, (x.total - lo) / Math.max(1, hi - lo)));
      const left = Math.max(0, hi - x.total);
      const n = fmt(x.total);
      const ns = fitIn(`${n} XP`, MAXW, [96, 72, 56, 48], "hero");
      const m = text(n, ns, CREAM, { top: 0, left: 0 }, "hero");
      const blockH = m.bottom - m.top + 16 + 12 + 40 + 24 + 16 + 12;
      const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
      const h = text(n, ns, CREAM, { top: y0, left: TEXT_EDGE }, "hero");
      h.draw(g);
      text("XP", Math.round(ns / 2), acc, { top: h.bottom - Math.round(ns * 0.4), left: h.right + 12 }, "hero").draw(g);
      const c = text(tr(`level ${x.level} of 25`, `nível ${x.level} de 25`), 12, acc, { top: h.bottom + 16, left: TEXT_EDGE }, "bold");
      c.draw(g);
      // The bar to the next level, 20 cells.
      const BY = c.bottom + 40, cells = 20, cw = MAXW / cells;
      for (let i = 0; i < cells; i++) rect(g, TEXT_EDGE + i * cw, BY, cw - 4, 24, i < Math.round(k * cells) ? acc : RAISED);
      const nx = x.level >= 25 ? tr("Max level.", "Nível máximo.") : tr(`${fmt(left)} XP to level ${x.level + 1}`, `faltam ${fmt(left)} XP pro nível ${x.level + 1}`);
      text(nx, fitIn(nx, MAXW, [12], "bold"), CREAM, { top: BY + 24 + 16, left: TEXT_EDGE }, "bold").draw(g);
      foot(g, acc);
    },
  };
}

// ─── 3. Patch: the tier as an embroidered badge, stitched edge, the title across it ───

function patchCard(x: Xp): Card {
  return {
    id: "level-patch",
    get name() {
      return tr("Patch", "Patch");
    },
    draw(g, { acc }) {
      const r = rankFromLevel(x.level);
      const L = cardLabel(tr("Earned in Git City", "Conquistado na Git City"), acc);
      L.draw(g);
      // A shield: straight top, sides that taper into a point, drawn in 4-unit rows.
      const SW = 216, SH = 256, cx = W / 2, SY = Math.round(L.bottom + (488 - L.bottom - SH - 48) / 2);
      const half = (y: number) => {
        const f = y / SH;
        return f < 0.55 ? SW / 2 : (SW / 2) * Math.max(0, 1 - (f - 0.55) / 0.45) ** 0.8;
      };
      const fill = (inset: number, c: string) => {
        for (let y = inset; y < SH - inset; y += 4) {
          const w = Math.round((half(y) - inset) / 4) * 4;
          if (w > 0) rect(g, cx - w, SY + y, 2 * w, 4, c);
        }
      };
      fill(0, mix(acc, INK, 0.3));
      fill(8, INK);
      // Stitches along the inner edge.
      for (let y = 12; y < SH - 16; y += 8) {
        const w = Math.round((half(y) - 12) / 4) * 4;
        if (w > 4) {
          rect(g, cx - w, SY + y, 4, 4, acc);
          rect(g, cx + w - 4, SY + y, 4, 4, acc);
        }
      }
      for (let xx = cx - SW / 2 + 16; xx < cx + SW / 2 - 16; xx += 8) rect(g, xx, SY + 12, 4, 4, acc);
      const tier = text(r.tier.name.toUpperCase(), 12, acc, { top: SY + 36 }, "bold");
      tier.draw(g);
      const lv = text(String(x.level), 56, CREAM, { top: tier.bottom + 20 }, "hero");
      lv.draw(g);
      const title = r.title.toUpperCase();
      text(cutTo(title, 12, SW - 64, "bold"), fitIn(title, SW - 64, [16, 12], "bold"), CREAM, { top: lv.bottom + 20 }, "bold").draw(g);
      const sub = tr(`Level ${x.level} of 25`, `Nível ${x.level} de 25`);
      text(sub, 12, CREAM, { top: SY + SH + 32 }, "bold").draw(g);
      foot(g, acc);
    },
  };
}

// ─── 4. Business card: the rank as a job title, Git City as the company ──────────────

function bizCard(x: Xp): Card {
  return {
    id: "level-business",
    get name() {
      return tr("Business card", "Cartão de visita");
    },
    draw(g, { v, acc }) {
      const r = rankFromLevel(x.level);
      const L = cardLabel(tr("My new job title", "Meu novo cargo"), acc);
      L.draw(g);
      // The card: cream stock with a thin accent rule, lying on the dark table, a second one under it.
      const CW = MAXW, CH = 176;
      const CY = Math.round(L.bottom + (488 - L.bottom - CH - 56) / 2);
      rect(g, TEXT_EDGE + 10, CY + 10, CW, CH, "#2a2620");
      rect(g, TEXT_EDGE, CY, CW, CH, CREAM);
      rect(g, TEXT_EDGE, CY, 8, CH, acc === CREAM ? INK : acc);
      const IN = TEXT_EDGE + 28, room = CW - 44;
      const nm = `@${v.login}`;
      const n = text(cutTo(nm, 16, room, "bold"), fitIn(nm, room, [16, 12], "bold"), INK, { top: CY + 28, left: IN }, "bold");
      n.draw(g);
      const title = r.title;
      const t = text(title, fitIn(title, room, [24, 20, 16], "hero"), INK, { top: n.bottom + 16, left: IN }, "hero");
      t.draw(g);
      rect(g, IN, t.bottom + 20, 48, 2, mix(INK, CREAM, 0.5));
      text("Git City", 12, INK, { top: t.bottom + 36, left: IN }, "bold").draw(g);
      text(tr(`Level ${x.level} of 25`, `Nível ${x.level} de 25`), 12, mix(INK, CREAM, 0.3), { top: t.bottom + 60, left: IN }, "bold").draw(g);
      const sub = x.level > x.levelJan ? tr(`Promoted ${x.level - x.levelJan} times in ${v.year}.`, `Promovido ${x.level - x.levelJan} vezes em ${v.year}.`) : tr(`${fmt(x.year)} XP in ${v.year}.`, `${fmt(x.year)} XP em ${v.year}.`);
      text(x.level - x.levelJan === 1 ? tr(`Promoted once in ${v.year}.`, `Promovido uma vez em ${v.year}.`) : sub, 12, CREAM, { top: CY + CH + 40 }, "bold").draw(g);
      foot(g, acc);
    },
  };
}

export const levelCards = (v: View): Card[] => {
  const x = v.x?.game?.xp;
  return x ? [upCard(x), xpCard(x), patchCard(x), bizCard(x)] : [];
};
