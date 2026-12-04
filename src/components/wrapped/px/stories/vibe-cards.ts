import { CREAM, MUTED, TEXT_EDGE, fmt, tr } from "../core";
import { foot, type Card } from "../cards";
import type { View } from "../view";
import { MAXW, cardLabel, fitIn, pctSign, rect, statRow, text, widthOf } from "./card-kit";
import { fitLines } from "./helpers-c";
import { tierOf, vibeOf, type Vibe } from "./vibe";

// #19 Vibe check's share cards. Why people post it: it's a personality type ("Vibe coder",
// "Artisanal") and every dev has a side in the AI argument. The data is the dev's sampled commits and
// how many carry an AI co-author trailer, so every line counts commits with an AI co-author.

const OTHER = "#2a2a30";
const commits = (n: number) => (n === 1 ? "commit" : "commits");
const pctOf = (v: View) => Math.round(vibeOf(v).share * 100);
const sampleLine = (v: View) => tr(`of my ${fmt(vibeOf(v).sampled)} commits in ${v.year}`, `dos meus ${fmt(vibeOf(v).sampled)} commits de ${v.year}`);
/** "Claude" when Claude signs most, else "the AI": the subject of every joke. */
const ai = (V: Vibe) => (V.claude ? { en: "Claude", pt: "o Claude", PT: "O CLAUDE" } : { en: "the AI", pt: "a IA", PT: "A IA" });

/** Rule 8/9: a dev-world joke per tier, first person, true for everyone in that tier. */
function joke(V: Vibe) {
  const a = ai(V);
  if (V.share >= 0.5) return tr(`${cap(a.en)} typed. I approved.`, `${cap(a.pt)} digitou. Eu aprovei.`);
  if (V.share >= 0.15) return tr(`${cap(a.en)} types, I take the credit.`, `${cap(a.pt)} digita, eu levo o crédito.`);
  if (V.signed > 0) return tr("AI only when the deadline hits.", "IA só quando o prazo aperta.");
  if (V.file) return tr(`I have a ${V.file}. For decoration.`, `Tenho um ${V.file}. De enfeite.`);
  return tr("All by hand. Like it's 2019.", "Tudo na mão. Igual 2019.");
}
const cap = (x: string) => x[0].toUpperCase() + x.slice(1);

// ─── 1. Type: the vibe word huge, the fact behind it ─────────────────────────────────

function typeCard(v: View): Card {
  return {
    id: "vibe-type",
    get name() {
      return tr("Type", "Tipo");
    },
    draw(g, { acc }) {
      const V = vibeOf(v), T = tierOf(V);
      const L = cardLabel(tr(`My ${v.year} vibe check`, `Meu vibe check de ${v.year}`), acc);
      L.draw(g);
      const f = fitLines(T.word.toUpperCase(), MAXW, [[48, 1], [40, 1], [32, 2]], "hero");
      const lineH = Math.round(f.size * 0.8), LG = 16;
      // Break the joke at its comma or full stop, so each line is one beat.
      const J = joke(V), cut = J.search(/[,.] /);
      const fl = cut > 0 && fitIn(J.slice(0, cut + 1), MAXW, [16], "bold") === 16 && fitIn(J.slice(cut + 2), MAXW, [16], "bold") === 16 ? { lines: [J.slice(0, cut + 1), J.slice(cut + 2)], size: 16 } : fitLines(J, MAXW, [[16, 2], [12, 2]], "bold");
      const flH = Math.round(fl.size * 0.8);
      const blockH = f.lines.length * lineH + (f.lines.length - 1) * LG + 32 + fl.lines.length * flH + (fl.lines.length - 1) * 10;
      let y = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
      f.lines.forEach((ln) => {
        const t = text(ln, f.size, CREAM, { top: y }, "hero");
        t.draw(g);
        y = t.bottom + LG;
      });
      y += 32 - LG;
      fl.lines.forEach((ln) => {
        const t = text(ln, fl.size, acc, { top: y }, "bold");
        t.draw(g);
        y = t.bottom + 10;
      });
      foot(g, acc);
    },
  };
}

// ─── 2. Reveal: the AI co-author share huge, what it counts ──────────────────────────

function revealCard(v: View): Card {
  return {
    id: "vibe-reveal",
    get name() {
      return tr("Reveal", "Revelação");
    },
    draw(g, { acc }) {
      const L = cardLabel(tr(`My commits in ${v.year}`, `Meus commits em ${v.year}`), acc);
      L.draw(g);
      const pv = String(pctOf(v));
      const m = text(pv, 128, CREAM, { top: 0, left: 0 }, "hero");
      const V = vibeOf(v);
      const word = tr(`WAS ${ai(V).en.toUpperCase()}`, `FOI ${ai(V).PT}`);
      const ws = fitIn(word, MAXW, [24, 20, 16], "bold");
      const kick = V.signed === 0 ? tr("At least in the git log.", "Pelo menos no git log.") : null;
      const blockH = m.bottom - m.top + 18 + ws + 18 + 12 + (kick ? 24 + 12 : 0);
      const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
      const W0 = m.right - m.left + 12 + 16 * 5;
      const p = text(pv, 128, CREAM, { top: y0 - m.top, left: Math.round(180 - W0 / 2) }, "hero");
      p.draw(g);
      pctSign(g, p.right + 12, p.bottom, 16, CREAM);
      const n = text(word, ws, acc, { top: p.bottom + 18 }, "bold");
      n.draw(g);
      const sl = text(sampleLine(v), 12, CREAM, { top: n.bottom + 18 });
      sl.draw(g);
      if (kick) text(kick, 12, MUTED, { top: sl.bottom + 24 }).draw(g);
      foot(g, acc);
    },
  };
}

// ─── 3. Hundred: 100 squares, the AI co-authored ones in the accent ──────────────────

function hundredCard(v: View): Card {
  return {
    id: "vibe-hundred",
    get name() {
      return tr("Hundred", "Cem");
    },
    draw(g, { acc }) {
      const pct = pctOf(v);
      const L = cardLabel(tr(`My commits in ${v.year}`, `Meus commits de ${v.year}`), acc, { left: TEXT_EDGE });
      L.draw(g);
      const C = 24, GAP = 4, GH = 10 * (C + GAP) - GAP;
      const blockH = GH + 24 + 12 + 12 + 12;
      const GY = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
      for (let i = 0; i < 100; i++) rect(g, TEXT_EDGE + (i % 10) * (C + GAP), GY + Math.floor(i / 10) * (C + GAP), C, C, i < pct ? acc : OTHER);
      const a = ai(vibeOf(v));
      const k = text(pct === 0 ? tr("None are the AI's. I swear.", "Nenhum é da IA. Juro.") : tr(`${pct} are ${a.en}'s.`, `${pct} são d${a.pt}.`), 12, CREAM, { top: GY + GH + 24, left: TEXT_EDGE });
      k.draw(g);
      text(tr("Each square is 1%.", "Cada quadrado é 1%."), 12, MUTED, { top: k.bottom + 12, left: TEXT_EDGE }).draw(g);
      foot(g, acc);
    },
  };
}

// ─── 4. Count: the co-authored commits (or all of them, by hand), co-author and agent file ──

function countCard(v: View): Card {
  return {
    id: "vibe-count",
    get name() {
      return tr("Count", "Contagem");
    },
    draw(g, { acc }) {
      const V = vibeOf(v);
      const L = cardLabel(tr(`My ${v.year} with AI`, `Meu ${v.year} com IA`), acc, { left: TEXT_EDGE });
      L.draw(g);
      const by = V.signed > 0;
      const n = by ? V.signed : V.sampled;
      const num = fmt(n);
      const noun = commits(n).toUpperCase();
      const ns = fitIn(num, MAXW - widthOf(noun, 24, "bold") - 12, [96, 72, 64, 56, 48], "hero");
      const m = text(num, ns, CREAM, { top: 0, left: 0 }, "hero");
      const blockH = m.bottom - m.top + 16 + 12 + 48 + 1 + 24 + 32;
      const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
      const t = text(num, ns, CREAM, { top: y0 - m.top, left: TEXT_EDGE }, "hero");
      t.draw(g);
      text(noun, 24, acc, { top: t.bottom - 19, left: t.right + 12 }, "bold").draw(g);
      const line = by ? tr(`with ${ai(V).en} in Co-authored-by`, `com ${ai(V).pt} no Co-authored-by`) : tr("and no AI in Co-authored-by", "e nenhuma IA no Co-authored-by");
      const c = text(line, 12, CREAM, { top: t.bottom + 16, left: TEXT_EDGE });
      c.draw(g);
      rect(g, TEXT_EDGE, c.bottom + 48, MAXW, 1, OTHER);
      statRow(g, c.bottom + 48 + 24, [
        [tr("MY PAIR", "MEU PAR"), by ? (V.claude ? "Claude" : tr("AI", "IA")) : tr("Nobody", "Ninguém")],
        [tr("AI MANUAL", "MANUAL DA IA"), V.file ?? tr("None", "Nenhum")],
      ], CREAM);
      foot(g, acc);
    },
  };
}

export const vibeCards = (v: View): Card[] => (v.x && v.x.sampled >= 10 ? [typeCard(v), revealCard(v), hundredCard(v), countCard(v)] : []);
