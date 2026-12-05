import { TOP, BORDER, CREAM, LIME, MUTED, PX, RAISED, TEXT_EDGE, W, clamp, label, outBack, place, rnd, setSeed, textEl, tr, type El, type G } from "../core";
import { ambient } from "../scene";
import type { StoryDef } from "../story";
import type { View } from "../view";
import { fitLines } from "./helpers-c";
import { hit, pops, riser, tease, text } from "../sound";

// #13 + #14, the top language as one scene (approved 2026-12-03 as Card). #13 asks (no number):
// "What did you write the most?" with three answers, the dev's own and two popular decoys. #14
// reveals it on a collectible card, like Spotify's top artist: it spins in face down and flips to
// a file icon in the language's GitHub colour, the name, and its share. Only the winner shows.

// ── Shared ─────────────────────────────────────────────────────────────────────────────────────

const MAXW = W - 2 * TEXT_EDGE;
const fade = (g: G, el: El, a: number) => {
  if (a <= 0) return;
  g.globalAlpha = Math.min(1, a);
  el.real(g);
  g.globalAlpha = 1;
};
const rect = (g: G, x: number, y: number, w: number, h: number, c: string) => {
  const S = PX.S;
  g.fillStyle = c;
  g.fillRect(x * S, y * S, w * S, h * S);
};
const scaled = (g: G, cx: number, cy: number, k: number, fn: () => void) => {
  const S = PX.S;
  g.save();
  g.translate(cx * S, cy * S);
  g.scale(k, k);
  g.translate(-cx * S, -cy * S);
  fn();
  g.restore();
};

// GitHub linguist colours and file extensions for the common languages; others get lime and no icon text.
const LANG: Record<string, [string, string]> = {
  TypeScript: ["#3178c6", ".ts"], JavaScript: ["#f1e05a", ".js"], Python: ["#3572A5", ".py"], Go: ["#00ADD8", ".go"],
  Rust: ["#dea584", ".rs"], Java: ["#b07219", ".java"], "C++": ["#f34b7d", ".cpp"], C: ["#555555", ".c"], "C#": ["#178600", ".cs"],
  Ruby: ["#701516", ".rb"], PHP: ["#4F5D95", ".php"], Kotlin: ["#A97BFF", ".kt"], Swift: ["#F05138", ".swift"], Dart: ["#00B4AB", ".dart"],
  HTML: ["#e34c26", ".html"], CSS: ["#663399", ".css"], SCSS: ["#c6538c", ".scss"], Shell: ["#89e051", ".sh"], PLpgSQL: ["#336790", ".sql"],
  Vue: ["#41b883", ".vue"], Svelte: ["#ff3e00", ".svelte"], Lua: ["#000080", ".lua"], Elixir: ["#6e4a7e", ".ex"], Scala: ["#c22d40", ".scala"],
  "Jupyter Notebook": ["#DA5B0B", ".ipynb"], Zig: ["#ec915c", ".zig"], Haskell: ["#5e5086", ".hs"], Dockerfile: ["#384d54", "Dockerfile"],
  Nix: ["#7e7eff", ".nix"], MDX: ["#fcb32c", ".mdx"], Astro: ["#ff5a03", ".astro"], "Vim Script": ["#199f4b", ".vim"],
};
/** The bold pixel font has no "#" (C#, F#): those names use the regular pixel font. */
export const fontOf = (name: string) => (name.includes("#") ? "pixel" : "bold");
export const colorOf = (name: string) => LANG[name]?.[0] ?? LIME;
export const extOf = (name: string) => LANG[name]?.[1] ?? null;
/** Dark or light text on a colour, whichever reads. */
export const inkOn = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const l = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return l > 0.6 ? "#1e1e24" : "#f2f2f2";
};

/** The verdict after the share, true for any split. */
function verdict(pct: number) {
  return pct >= 80 ? tr("Loyal.", "Fiel.") : pct >= 50 ? tr("Clear favorite.", "Favorito claro.") : tr("Polyglot energy.", "Energia poliglota.");
}
const shareLine = (pct: number) => tr(`${pct}% of your code. ${verdict(pct)}`, `${pct}% do seu código. ${verdict(pct)}`);

// ── #13 the guess ───────────────────────────────────────────────────────────────────────────────

const POPULAR = ["TypeScript", "JavaScript", "Python", "Go", "Rust", "Java", "C++", "Ruby", "C#", "PHP", "Kotlin", "Swift"];
const hash = (s: string) => {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0;
  return (Math.abs(h) % 2147483646) + 1;
};

export const languageGuess: StoryDef = {
  id: "language-guess",
  when: (v) => v.langs.length > 0,
  make({ v, host, now, sound }) {
    const answer = v.langs[0].name;
    const hl = fitLines(tr("What did you write the most?", "O que você mais escreveu?"), MAXW, [[24, 2], [20, 3]], "bold");
    const sl = fitLines(tr("Prompts don't count.", "Prompt não conta."), MAXW, [[16, 1], [12, 2]]);
    const headH = hl.lines.length * hl.size + (hl.lines.length - 1) * 8;
    const OPTS_H = 3 * 46 + 2 * 10;
    const top = TOP; // the page's first line, under the header (core TOP)
    const heads = hl.lines.map((l, i) => label(l, hl.size, LIME, { top: top + i * (hl.size + 8), font: "bold" }));
    const subTop = top + headH + 16;
    const subs = sl.lines.map((l, i) => label(l, sl.size, CREAM, { top: subTop + i * (sl.size + 10) }));
    const optsTop = subTop + 16 + 36;
    const H0 = 0.15, S0 = 0.9, OPTS0 = 0.5;
    // After the pick: a dry line where the sub was.
    const rightL = label(tr("Called it.", "Acertou."), 16, LIME, { top: optsTop + OPTS_H + 36 });
    const wrongL = label(tr("Nope. Your commits disagree.", "Errou. Seus commits discordam."), 12, CREAM, { top: optsTop + OPTS_H + 38 });

    // Two popular decoys that aren't the dev's own languages; order fixed per dev.
    const own = new Set(v.langs.map((l) => l.name.toLowerCase()));
    setSeed(hash(v.login + ":" + v.year));
    const pool = POPULAR.filter((p) => !own.has(p.toLowerCase()));
    const opts = [answer];
    while (opts.length < 3 && pool.length) opts.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
    for (let i = opts.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [opts[i], opts[j]] = [opts[j], opts[i]];
    }
    const box = document.createElement("div");
    box.className = "opts";
    box.style.top = optsTop + "px";
    let picked: number | null = null;
    let at: number | null = null;
    const buttons = opts.map((o, i) => {
      const b = document.createElement("button");
      // The pixel web font has no "#": draw it from the monospace font (C#, F#).
      o.split("#").forEach((part, k) => {
        if (k) {
          const h = document.createElement("span");
          h.textContent = "#";
          h.style.fontFamily = "ui-monospace, monospace";
          b.appendChild(h);
        }
        b.appendChild(document.createTextNode(part));
      });
      b.onclick = () => {
        if (at !== null) return;
        picked = i;
        at = now();
        const right = opts[i] === answer;
        // Right: a chime and a lift as "Called it." pops; wrong: a drop.
        if (right) {
          sound({ at: 0, sfx: "chime", note: 2, gain: 0.8 });
          sound({ at: 0, sfx: "up", note: 4, gain: 0.55 });
        } else sound({ at: 0, sfx: "down", note: 2, gain: 0.6 });
        b.classList.add(right ? "right" : "wrong");
        setTimeout(() => buttons.forEach((x, j) => (opts[j] === answer ? x.classList.add("right") : j !== i && x.classList.add("fade"))), right ? 0 : 500);
      };
      box.appendChild(b);
      return b;
    });
    box.style.opacity = "0";
    box.style.transition = "opacity .3s";
    const stop = (e: Event) => e.stopPropagation();
    box.addEventListener("pointerdown", stop);
    box.addEventListener("click", stop);
    host.appendChild(box);
    const amb = ambient(131);
    return {
      // The player waits for a tap: the story ends a beat after the pick.
      get end() {
        return at === null ? 60 : at + 1.6;
      },
      // A swell left hanging, the question, the three answers showing up, then the dry line.
      cues: [tease(0.05), text(H0, 2), ...pops([OPTS0], 0.5), text(S0, 4, 0.7)],
      draw(g, t) {
        amb(g, t, -8);
        heads.forEach((e) => fade(g, e, (t - H0) / 0.3));
        subs.forEach((e) => fade(g, e, (t - S0) / 0.3));
        if (t > OPTS0 && box.style.opacity === "0") box.style.opacity = "1";
        if (at !== null && picked !== null) {
          const a = t - at;
          if (opts[picked] === answer) scaled(g, W / 2, rightL.box.y / PX.S + 8, 1 + 0.3 * (1 - outBack(clamp(a / 0.35))), () => fade(g, rightL, a * 6));
          else fade(g, wrongL, (a - 0.6) / 0.3);
        }
      },
      dispose() {
        box.remove();
      },
    };
  },
};

// ── 1. Card: a collectible card spins in face down, flips, and shows the language ───────────────

const CW = 200, CH = 250;
export const languageCard: StoryDef = {
  id: "language",
  when: (v) => v.langs.length > 0,
  make({ v }) {
    const top1 = v.langs[0];
    const col = colorOf(top1.name), ext = extOf(top1.name);
    const headL = label(tr("Your top language", "Sua linguagem do ano"), 12, MUTED, { top: 0 });
    const share = fitLines(shareLine(top1.pct), MAXW, [[16, 1], [12, 2]]);
    const shareH = share.lines.length * share.size + (share.lines.length - 1) * 10;
    const groupH = 12 + 20 + CH + 28 + shareH;
    const top = TOP; // the page's first line, under the header (core TOP)
    place(headL, { cx: W / 2, top });
    const CX = (W - CW) / 2, CY = top + 12 + 20;
    const shares = share.lines.map((l, i) => label(l, share.size, CREAM, { top: CY + CH + 28 + i * (share.size + 10) }));
    // Front: a file icon (the language's colour, its extension), the name, two stats.
    const IC = 96, IX = W / 2 - IC / 2, IY = CY + 28;
    const extEl = ext ? place(textEl(ext, ext.length > 5 ? 16 : 24, 0, inkOn(col), { font: "bold" }), { cx: W / 2, cy: IY + IC / 2 + 6 }) : null;
    const F = fontOf(top1.name);
    const nl = fitLines(top1.name, CW - 24, [[24, 1], [20, 1], [16, 2]], F);
    const statTop = CY + CH - 46;
    // The name sits centred between the icon and the stat's divider.
    const nameH = nl.lines.length * nl.size + (nl.lines.length - 1) * 6;
    const nameTop = Math.round((IY + IC + statTop - 12) / 2 - nameH / 2);
    const names = nl.lines.map((l, i) => label(l, nl.size, CREAM, { top: nameTop + i * (nl.size + 6), font: F }));
    const s1l = place(textEl(tr("OF YOUR CODE", "DO SEU CÓDIGO"), 8, 0, MUTED), { cx: W / 2, top: statTop });
    const s1v = place(textEl(`${top1.pct}%`, 16, 0, LIME, { font: "bold" }), { cx: W / 2, top: statTop + 14 });
    const back = place(textEl("git city", 16, 0, LIME, { font: "bold" }), { cx: W / 2, cy: CY + CH / 2 - 8 });
    const back2 = place(textEl("wrapped " + v.year, 12, 0, MUTED), { cx: W / 2, cy: CY + CH / 2 + 16 });
    const amb = ambient(132);
    const IN = 0.2, FLIP = 1.1, FD = 0.5, SHARE_IN = 0.5;
    // The flip is done (the front square to the screen) at FLIP + FD: that's the landing.
    const FACE_UP = FLIP + FD;
    const drawFace = (g: G, front: boolean) => {
      rect(g, CX, CY, CW, CH, RAISED);
      rect(g, CX, CY, CW, 2, front ? col : BORDER);
      rect(g, CX, CY + CH - 2, CW, 2, BORDER);
      rect(g, CX, CY, 2, CH, BORDER);
      rect(g, CX + CW - 2, CY, 2, CH, BORDER);
      if (!front) {
        // A pixel grid pattern on the back.
        for (let y = CY + 14; y < CY + CH - 14; y += 12) for (let x = CX + 14; x < CX + CW - 14; x += 12) rect(g, x, y, 4, 4, "#22222a");
        back.real(g);
        back2.real(g);
        return;
      }
      rect(g, CX + 2, CY + 2, CW - 4, 6, col);
      // The file icon: a page with a folded corner.
      rect(g, IX, IY, IC - 16, IC, col);
      rect(g, IX + IC - 16, IY + 16, 16, IC - 16, col);
      rect(g, IX + IC - 16, IY, 16, 16, RAISED);
      rect(g, IX + IC - 16, IY + 14, 14, 2, inkOn(col) === "#1e1e24" ? "#00000040" : "#ffffff40");
      extEl?.real(g);
      names.forEach((e) => e.real(g));
      rect(g, CX + 14, statTop - 12, CW - 28, 2, BORDER);
      s1l.real(g);
      s1v.real(g);
    };
    return {
      end: FLIP + FD + 1.4,
      // The card drops in face down, builds through the flip, locks face up, then the share line.
      cues: [...pops([IN], 0.6), riser(FACE_UP, FACE_UP - IN, 0.7), hit(FACE_UP, "lock"), text(FACE_UP + SHARE_IN, 4, 0.6)],
      draw(g, t) {
        amb(g, t, -8);
        fade(g, headL, (t - FLIP - FD) / 0.3);
        const ink = clamp((t - IN) / 0.5);
        if (ink <= 0) return;
        // Spins in face down, then flips around its vertical axis.
        const S = PX.S;
        const f = clamp((t - FLIP) / FD);
        const sx = f < 0.5 ? Math.cos(f * Math.PI) : -Math.cos(f * Math.PI);
        const rise = (1 - outBack(ink)) * 60;
        g.save();
        g.globalAlpha = Math.min(1, ink * 2);
        g.translate((W / 2) * S, (CY + CH / 2 + rise) * S);
        g.rotate((1 - ink) * -0.3);
        g.scale(Math.max(0.02, Math.abs(sx)), 1);
        g.translate(-(W / 2) * S, -(CY + CH / 2) * S);
        drawFace(g, f >= 0.5);
        g.restore();
        // A shine sweeps across the front once it's up.
        const sh = clamp((t - FLIP - FD) / 0.6);
        if (sh > 0 && sh < 1) {
          g.save();
          g.beginPath();
          g.rect(CX * S, CY * S, CW * S, CH * S);
          g.clip();
          g.globalAlpha = 0.18;
          const x = CX - 60 + (CW + 120) * sh;
          for (let i = 0; i < 6; i++) rect(g, x + i * 4, CY + i * (CH / 6), 24, CH / 6, "#ffffff");
          g.restore();
        }
        shares.forEach((e) => fade(g, e, (t - FLIP - FD - SHARE_IN) / 0.3));
      },
    };
  },
};
