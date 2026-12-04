import { CREAM, MUTED, PX, W, cutTo, fmt, mix, tr } from "../core";
import { foot, type Card } from "../cards";
import { MAXW, cardLabel, fitIn, framedFace, pctSign, rect, text, widthOf } from "./card-kit";
import { front } from "./dev-card";

// #32 Dev card's share cards. Why people post it: it's a collectible with their face, and a card
// begs for "what did you pull?". So: the card itself, its back with the stats, the sealed pack, and
// the binder where only one card of thousands has their face.

const INK = "#0d0d0f";
const BODY = "#101015", RULE = "#2a2a32";

// ─── 1. Front: the story's card, as it was dealt, in the chosen accent ───────────────

const frontCard: Card = {
  id: "devcard-front",
  get name() {
    return tr("Card", "Carta");
  },
  draw(g, { v, img, acc }) {
    cardLabel(tr(`My ${v.year} card`, `Minha carta de ${v.year}`), acc).draw(g);
    // The story draws it with its top at y 112; 20 lower clears the label.
    g.save();
    g.translate(0, 20 * PX.S);
    front(v, img as HTMLImageElement, acc)(g, 99);
    g.restore();
    foot(g, acc);
  },
};

// ─── 2. Rating: the dev's face big, their Git City rank as the player's rating ───────

const ratingCard: Card = {
  id: "devcard-rating",
  get name() {
    return tr("Rating", "Nota");
  },
  draw(g, { v, img, acc }) {
    const L = cardLabel(tr(`My ${v.year} rating`, `Minha nota de ${v.year}`), acc);
    L.draw(g);
    const top = v.topPercent != null;
    const big = top ? `TOP ${v.topPercent}` : fmt(v.total);
    const line = top ? tr("of Git City devs", "dos devs da Git City") : tr(`contributions in ${v.year}`, `contribuições em ${v.year}`);
    // The hero's width counts the drawn % sign, so the whole line stays inside x 40-320.
    const wOf = (z: number) => widthOf(big, z, "hero") + (top ? 8 + Math.round(z / 7) * 5 : 0);
    const FS = 160, hs = [64, 56, 48, 40, 32].find((z) => wOf(z) <= MAXW) ?? 32;
    const m = text(big, hs, CREAM, { top: 0 }, "hero");
    const blockH = FS + 40 + (m.bottom - m.top) + 16 + 12;
    const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
    framedFace(g, img, W / 2 - FS / 2, y0, FS, acc, 4, 32);
    const pw = wOf(hs);
    const n = text(big, hs, CREAM, { top: y0 + FS + 40, left: Math.round(W / 2 - pw / 2) }, "hero");
    n.draw(g);
    if (top) pctSign(g, n.right + 8, n.bottom, Math.round(hs / 7), CREAM);
    text(line, 12, acc, { top: n.bottom + 16 }, "bold").draw(g);
    foot(g, acc);
  },
};

// ─── 3. Pack: the sealed booster the card came in ────────────────────────────────────

const packCard: Card = {
  id: "devcard-pack",
  get name() {
    return tr("Pack", "Pacote");
  },
  draw(g, { v, acc }) {
    const L = cardLabel(tr(`My ${v.year} pack`, `Meu pacote de ${v.year}`), acc);
    L.draw(g);
    const PW = 200, PH = 300, PX0 = W / 2 - PW / 2, PY = L.bottom + 36;
    const dark = mix(acc, INK, 0.55);
    rect(g, PX0, PY, PW, PH, acc);
    // Foil stripes and the crimped seals top and bottom.
    for (let k = -PH; k < PW; k += 24) for (let y = 0; y < PH; y += 4) {
      const x = k + y * 0.5;
      if (x >= 0 && x < PW - 8) rect(g, PX0 + x, PY + y, 8, 4, mix(acc, "#ffffff", 0.18));
    }
    for (const sy of [PY, PY + PH - 20]) {
      rect(g, PX0, sy, PW, 20, dark);
      for (let x = 0; x < PW; x += 8) rect(g, PX0 + x + 2, sy + 4, 4, 12, mix(dark, INK, 0.4));
    }
    rect(g, PX0 + 4, PY + PH / 2 - 12, 4, 24, mix(dark, INK, 0.2));
    // The window: dark plate with the logo and the set.
    const WX = PX0 + 24, WW = PW - 48, WY = PY + 64, WH = 160;
    rect(g, WX, WY, WW, WH, INK);
    const g1 = text("GIT", 24, CREAM, { top: WY + 28 }, "bold");
    g1.draw(g);
    const g2 = text("CITY", 24, acc, { top: g1.bottom + 8 }, "bold");
    g2.draw(g);
    text(`${v.year} WRAPPED`, 8, MUTED, { top: g2.bottom + 16 }, "bold").draw(g);
    const one = tr("1 CARD", "1 CARTA");
    const bw = widthOf(one, 8, "bold") + 16;
    rect(g, W / 2 - bw / 2, WY + WH - 32, bw, 18, acc);
    text(one, 8, INK, { top: WY + WH - 27 }, "bold").draw(g);
    const cap = tr("Only one card has my face.", "Só uma carta tem a minha cara.");
    text(cap, fitIn(cap, 280, [12, 8]), MUTED, { top: PY + PH + 24 }).draw(g);
    foot(g, acc);
  },
};

// ─── 4. Binder: a page of sealed cards, one face up, the dev's ───────────────────────

const binderCard: Card = {
  id: "devcard-binder",
  get name() {
    return tr("Binder", "Fichário");
  },
  draw(g, { v, img, acc }) {
    const of = v.rank?.of;
    const L = cardLabel(of ? tr(`One of ${fmt(of)} cards`, `Uma de ${fmt(of)} cartas`) : tr("One card with my face", "Uma carta com a minha cara"), acc);
    L.draw(g);
    const cw = 76, ch = 104, gap = 12;
    const GW = 3 * cw + 2 * gap, GH = 3 * ch + 2 * gap;
    const gx = W / 2 - GW / 2, gy = Math.round(L.bottom + (488 - L.bottom - GH) / 2);
    // The binder page behind the sleeves.
    rect(g, gx - 12, gy - 12, GW + 24, GH + 24, "#17171c");
    for (let i = 0; i < 9; i++) {
      const x = gx + (i % 3) * (cw + gap), y = gy + Math.floor(i / 3) * (ch + gap);
      if (i === 4) {
        rect(g, x, y, cw, ch, acc);
        rect(g, x + 4, y + 4, cw - 8, ch - 8, BODY);
        framedFace(g, img, x + 14, y + 14, cw - 28, acc, 2, 16);
        text(cutTo(`@${v.login}`, 8, cw - 12, "bold"), 8, CREAM, { top: y + cw - 2, cx: x + cw / 2 }, "bold").draw(g);
        continue;
      }
      // A card back: dark, a thin frame, GC in the middle.
      rect(g, x, y, cw, ch, "#24242b");
      rect(g, x + 4, y + 4, cw - 8, ch - 8, BODY);
      rect(g, x + 10, y + 10, cw - 20, 1, RULE);
      rect(g, x + 10, y + ch - 11, cw - 20, 1, RULE);
      text("GC", 12, "#3a3a44", { top: y + ch / 2 - 5, cx: x + cw / 2 }, "bold").draw(g);
    }
    foot(g, acc);
  },
};

export const devCardCards = (): Card[] => [frontCard, ratingCard, packCard, binderCard];
