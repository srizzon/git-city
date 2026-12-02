import {
  CREAM, DIM, GROUND, LIME, MARGIN, MUTED, PX, W,
  clamp, cityLayout, cutTo, drawCity, fadeText, fitSize, label, outCubic, place, rnd, setSeed, textEl, wpx, type El, type G, tr,
} from "../core";
import type { StoryDef } from "../story";

// S5q (approved): guess first ("What did you write the most?"), then the answer is typed big
// with a block cursor; every key switches on some of the city's windows. Then the share and #2/#3.

const ROW_COLORS = [LIME, "#5ec8f0", "#f27ab8"];
const POPULAR = ["TypeScript", "JavaScript", "Python", "Go", "Rust", "Java", "C++", "Ruby", "C#", "PHP", "Kotlin", "Swift"];

const hash = (s: string) => {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0;
  return (Math.abs(h) % 2147483646) + 1;
};

interface Line {
  pre: El[];
  x0: number;
  top: number;
  h: number;
  len: number;
}
interface Word {
  lines: Line[];
  size: number;
  bottom: number;
  chars: number;
}

// The language, big: one size for the whole word (fitted to the width, at most 48), split per word if it gets too small.
function bigWord(name: string, top: number): Word {
  const full = W - 2 * MARGIN - 56; // room for the cursor
  let lines = [name];
  let size = Math.min(48, fitSize(name, full));
  if (size < 32 && name.includes(" ")) {
    lines = name.split(" ").filter(Boolean);
    size = Math.min(48, ...lines.map((l) => fitSize(l, full)));
  }
  // every prefix of every line, pre-rendered so typing costs nothing per frame
  let y = top;
  const out = lines.map((l) => {
    const whole = textEl(l, size, 0, LIME);
    const x0 = (W - wpx(whole)) / 2;
    const pre = [...l].map((_, i) => place(textEl(l.slice(0, i + 1), size, 0, LIME), { left: x0, top: y }));
    const line: Line = { pre, x0, top: y, h: place(whole, { left: x0, top: y }).bottom - y, len: l.length };
    y = line.top + line.h + 12;
    return line;
  });
  return { lines: out, size, bottom: y - 12, chars: lines.reduce((a, l) => a + l.length, 0) };
}

// Key times: a human rhythm, a little uneven.
function keyTimes(n: number, at: number) {
  setSeed(21);
  const ts: number[] = [];
  let t = at;
  for (let i = 0; i < n; i++) {
    t += 0.07 + rnd() * 0.07;
    ts.push(t);
  }
  return ts;
}

function drawTyped(g: G, wd: Word, t: number, keys: number[], idleCursor = true) {
  const S = PX.S;
  const typed = keys.filter((k) => t >= k).length;
  let left = typed;
  let cur: { x: number; y: number; h: number } | null = null;
  for (let li = 0; li < wd.lines.length; li++) {
    const l = wd.lines[li];
    const k = Math.min(l.len, left);
    left -= k;
    if (k > 0) l.pre[k - 1].real(g);
    if (cur === null && (k < l.len || li === wd.lines.length - 1)) {
      const x = k > 0 ? l.x0 + wpx(l.pre[k - 1]) + wd.size * 0.12 : l.x0;
      cur = { x, y: l.top, h: l.h };
    }
  }
  // the cursor: solid while typing, blinking once done
  const done = typed >= wd.chars, idle = t < keys[0];
  if (idle && !idleCursor) return typed;
  if (done && t > keys[keys.length - 1] + 0.9) return typed; // the cursor leaves; the word sits centred
  const c = cur;
  if (c && (!(done || idle) || Math.floor(t * 2.4) % 2 === 0)) {
    g.fillStyle = LIME;
    g.fillRect(c.x * S, c.y * S, Math.round(wd.size * 0.5) * S, c.h * S);
  }
  return typed;
}

// The city at night: windows dark; every key you type switches some on. Once the word is done, they blink like always.
function nightCity(months: number[]) {
  const blds = cityLayout(months);
  setSeed(33);
  blds.forEach((b) => b.wins.forEach((w) => (w.r = rnd())));
  return (g: G, t: number, lit: number) => {
    const S = PX.S;
    drawCity(g, t, blds, () => ({}));
    blds.forEach((b) => {
      for (const w of b.wins) {
        const on = (w.r ?? 0) < lit && (lit < 1 || Math.sin(t * w.sp + w.ph) > -0.1);
        g.fillStyle = on ? LIME : DIM;
        g.fillRect((b.x + w.dx) * S, (GROUND - (w.f + 1) * b.U + 2) * S, 3 * S, 3 * S);
      }
    });
  };
}

// One list row: rank, colour chip, name, share.
interface Row {
  rank: El;
  name: El;
  num: El;
  top: number;
  color: string;
  bottom: number;
}
function row(name: string, pct: number, i: number, top: number, color: string): Row {
  const size = 14;
  const rank = place(textEl(`#${i + 1}`, size, 0, MUTED), { left: MARGIN, top });
  const num = textEl(`${pct}%`, size, 0, CREAM);
  place(num, { left: W - MARGIN - wpx(num), top });
  const room = W - MARGIN - wpx(num) - 12 - (MARGIN + 52);
  const nm = place(textEl(cutTo(name, size, room), size, 0, CREAM), { left: MARGIN + 52, top });
  return { rank, name: nm, num, top, color, bottom: Math.max(nm.bottom, rank.bottom) };
}
function drawRow(g: G, rw: Row, a: number) {
  if (a <= 0) return;
  const S = PX.S;
  const k = outCubic(clamp(a / 0.35));
  g.save();
  g.globalAlpha = k;
  g.translate(-14 * (1 - k) * S, 0);
  rw.rank.real(g);
  rw.name.real(g);
  rw.num.real(g);
  const ch = rw.bottom - rw.top;
  g.fillStyle = rw.color;
  g.fillRect((MARGIN + 34) * S, (rw.top + ch / 2 - 4) * S, 8 * S, 8 * S);
  g.restore();
}

export const language: StoryDef = {
  id: "language",
  when: (v) => v.langs.length > 0,
  make({ v, host, now }) {
    const langs = v.langs;
    const answer = langs[0].name;
    const q1 = label(tr("What did you write", "O que você mais"), 20, CREAM, { top: 96 });
    const q2 = label(tr("the most?", "escreveu?"), 20, CREAM, { top: q1.bottom + 10 });
    const wd = bigWord(answer, q2.bottom + 70);
    // Under the word: the share, then the runners-up as list rows (none when one language is 100%).
    const pct = label(tr(`${langs[0].pct}% of your code`, `${langs[0].pct}% do seu código`), 16, CREAM, { top: wd.bottom + 36 });
    const rows = langs.slice(1, 3).map((l, i) => row(l.name, l.pct, i + 1, pct.bottom + 40 + i * 30, ROW_COLORS[i + 1]));

    // Two popular decoys that aren't any of the dev's own languages, and the order, fixed per dev.
    const own = new Set(langs.map((l) => l.name.toLowerCase()));
    setSeed(hash(v.login + ":" + v.year));
    const pool = POPULAR.filter((p) => !own.has(p.toLowerCase()));
    const decoys: string[] = [];
    while (decoys.length < 2 && pool.length) decoys.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
    const opts = [answer, ...decoys];
    for (let i = opts.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [opts[i], opts[j]] = [opts[j], opts[i]];
    }

    const box = document.createElement("div");
    box.className = "opts";
    box.style.top = q2.bottom + 36 + "px";
    let picked: number | null = null;
    let at: number | null = null;
    let keys: number[] | null = null;
    let stage = 0;
    const buttons = opts.map((o, i) => {
      const b = document.createElement("button");
      b.textContent = o;
      b.onclick = () => {
        if (at !== null) return;
        picked = i;
        at = now();
        b.classList.add("picked");
      };
      box.appendChild(b);
      return b;
    });
    const stop = (e: Event) => e.stopPropagation();
    box.addEventListener("pointerdown", stop);
    box.addEventListener("click", stop);
    host.appendChild(box);
    const city = nightCity(v.months);

    return {
      draw(g, t) {
        const a = at === null ? null : t - at;
        const right = picked !== null && opts[picked] === answer;
        if (a !== null && stage === 0) {
          stage = 1;
          if (!right && picked !== null) buttons[picked].classList.add("wrong");
        }
        if (a !== null && stage === 1 && a > (right ? 0 : 0.6)) {
          stage = 2;
          buttons.forEach((b, i) => {
            if (opts[i] === answer) b.classList.add("right");
            else if (i !== picked) b.classList.add("fade");
          });
        }
        if (a !== null && stage === 2 && a > (right ? 0.7 : 1.3)) {
          stage = 3;
          box.style.transition = "opacity .3s";
          box.style.opacity = "0";
          box.style.pointerEvents = "none";
          keys = keyTimes(wd.chars, t + 0.45);
        }
        let typed = 0;
        if (keys) typed = drawTyped(g, wd, t, keys, false);
        city(g, t, typed / wd.chars);
        q1.real(g);
        q2.real(g);
        if (keys) {
          const done = keys[keys.length - 1];
          fadeText(g, pct, t, done + 0.5);
          rows.forEach((r, i) => drawRow(g, r, t - done - 0.9 - i * 0.25));
        }
      },
      dispose() {
        box.remove();
      },
    };
  },
};
