import { BORDER, CREAM, LIME, LV, MUTED, PX, TEXT_EDGE, W, clamp, fmt, label, outCubic, place, textEl, tr, type El, type G } from "../core";
import type { StoryDef } from "../story";
import type { View } from "../view";
import { fitLines } from "./helpers-c";
import { hit, riser, text } from "../sound";

// #19 vibe check, approved 2026-12-03 as Meter: a needle swings from "by hand" to "full vibe" and
// lands on an identity label from the share of sampled commits an AI co-signed (Co-Authored-By
// trailers) and the agent file (CLAUDE.md / AGENTS.md / .cursorrules). Works for everyone: zero AI
// is "Artisanal".

const MAXW = W - 2 * TEXT_EDGE;

export interface Vibe {
  signed: number;
  sampled: number;
  share: number;
  who: string; // "Claude" or "an AI"
  claude: boolean;
  file: string | null;
  big: number;
}
export function vibeOf(v: View): Vibe {
  const x = v.x!;
  const signed = x.ai.claude + x.ai.others;
  const sampled = Math.max(signed, x.sampled);
  const claude = x.ai.claude >= x.ai.others && x.ai.claude > 0;
  return { signed, sampled, share: sampled ? signed / sampled : 0, who: claude ? "Claude" : tr("an AI", "uma IA"), claude, file: x.ai.file, big: x.biggest?.additions ?? 0 };
}
const has = (v: View) => !!v.x && v.x.sampled >= 10;

const rect = (g: G, x: number, y: number, w: number, h: number, c: string, a = 1) => {
  if (w <= 0 || h <= 0 || a <= 0) return;
  const S = PX.S;
  g.globalAlpha = Math.min(1, a);
  g.fillStyle = c;
  g.fillRect(Math.round(x * S), Math.round(y * S), Math.round(w * S), Math.round(h * S));
  g.globalAlpha = 1;
};
const fade = (g: G, el: El, a: number) => {
  if (a <= 0) return;
  g.globalAlpha = Math.min(1, a);
  el.real(g);
  g.globalAlpha = 1;
};
const lines = (str: string, ladder: [number, number][], color: string, top: number, font: "pixel" | "bold" = "pixel") => {
  const f = fitLines(str, MAXW, ladder, font);
  return f.lines.map((l, i) => label(l, f.size, color, { top: top + i * (f.size + 8), font }));
};

// ─── Meter: a needle swings from "by hand" to "full vibe" and settles on an identity label. ──

export function tierOf(V: Vibe) {
  if (V.share >= 0.5) return { word: tr("Prompt engineer", "Engenheiro de prompt"), line: tr("The AI typed. You approved.", "A IA digitou. Você aprovou.") };
  // No "%": the pixel fonts draw it as a Z. "1 in 3" also reads more human.
  const every = Math.max(2, Math.round(1 / Math.max(V.share, 0.01)));
  if (V.share >= 0.15) return { word: "Vibe coder", line: tr(`1 in ${every} commits co-signed by ${V.who}.`, `1 a cada ${every} commits assinado ${V.claude ? "pelo Claude" : "por uma IA"}.`) };
  if (V.signed > 0) return { word: tr("Pair programmer", "Pair programmer"), line: tr(`${fmt(V.signed)} commits had a co-author.`, `${fmt(V.signed)} commits tiveram coautor.`) };
  if (V.file) return { word: tr("AI-curious", "Curioso de IA"), line: tr(`A ${V.file}, zero co-signs.`, `Um ${V.file}, zero coautoria.`) };
  return { word: tr("Artisanal", "Artesanal"), line: tr("Every line typed by hand.", "Cada linha digitada à mão.") };
}

export const vibe: StoryDef = {
  id: "vibe",
  when: has,
  make({ v }) {
    const V = vibeOf(v);
    const T = tierOf(V);
    const head = label(tr("Vibe check", "Vibe check"), 12, MUTED, { top: 96 });
    const cx = W / 2, cy = 300, R = 104;
    // Needle position: sqrt so small shares still move it; an agent file alone nudges it.
    const target = V.signed ? Math.sqrt(V.share) : V.file ? 0.12 : 0;
    const left = place(textEl(tr("BY HAND", "À MÃO"), 8, 0, MUTED), { cx: cx - R + 6, top: cy + 12 });
    const right = place(textEl(tr("FULL VIBE", "VIBE TOTAL"), 8, 0, MUTED), { cx: cx + R - 10, top: cy + 12 });
    const word = lines(T.word, [[32, 1], [24, 1], [20, 2]], LIME, 352, "bold");
    const fact = lines(T.line, [[16, 2], [12, 2]], CREAM, word[word.length - 1].bottom + 18, "bold");
    const kick = V.claude ? lines(tr(`"You're absolutely right!"`, `"Você está absolutamente certo!"`), [[12, 1], [12, 2]], MUTED, 486) : null;
    const END = 2.3;
    // The needle swings up at SWING over SWEEP, then wobbles back; the word lands at WORD, the
    // fact at FACT, Claude's catchphrase at KICK.
    const SWING = 0.5, SWEEP = 0.6, WORD = END - 0.2, FACT = END + 0.2, KICK = END + 0.7;
    return {
      end: END + 1,
      // The needle sweeps up to full vibe and drops back, tension while it wobbles, the word lands
      // with a hit, then the fact and the catchphrase.
      cues: [
        text(0.05, 2, 0.8),
        { at: SWING, sfx: "up", note: 0, gain: 0.6 },
        { at: SWING + SWEEP, sfx: "down", note: 4, gain: 0.5 },
        riser(WORD, WORD - SWING - SWEEP, 0.6),
        hit(WORD, "lock"),
        text(FACT, 4, 0.6),
        ...(kick ? [text(KICK, 3, 0.5)] : []),
      ],
      draw(g, t) {
        fade(g, head, clamp(t / 0.3));
        // The dial: blocks along a half circle, dark to lime.
        for (let i = 0; i <= 30; i++) {
          const f = i / 30, a = -Math.PI / 2 + f * Math.PI;
          const c = LV[Math.min(4, 1 + Math.floor(f * 4))];
          for (let r = R - 14; r <= R; r += 7) rect(g, cx + Math.sin(a) * r - 3, cy - Math.cos(a) * r - 3, 6, 6, c, clamp((t - f * 0.4) / 0.2));
        }
        fade(g, left, clamp((t - 0.3) / 0.3));
        fade(g, right, clamp((t - 0.5) / 0.3));
        // The needle sweeps all the way, comes back, wobbles and settles.
        const s = t - SWING;
        let p = 0;
        if (s > 0) p = s < SWEEP ? outCubic(s / SWEEP) : target + (1 - target) * Math.exp(-(s - SWEEP) * 5) * Math.cos((s - SWEEP) * 12);
        const a = -Math.PI / 2 + clamp(p) * Math.PI;
        for (let i = 0; i < 80; i += 2) rect(g, cx + Math.sin(a) * i - 2, cy - Math.cos(a) * i - 2, 4, 4, CREAM);
        rect(g, cx - 8, cy - 8, 16, 16, BORDER);
        rect(g, cx - 4, cy - 4, 8, 8, LIME);
        word.forEach((e, i) => fade(g, e, clamp((t - WORD - i * 0.1) / 0.25)));
        fact.forEach((e, i) => fade(g, e, clamp((t - FACT - i * 0.1) / 0.3)));
        kick?.forEach((e) => fade(g, e, clamp((t - KICK) / 0.3)));
      },
    };
  },
};
