import {
  BORDER, BODY, CREAM, DIM, LIME, MARGIN, MUTED, PX, RAISED, W,
  clamp, easeIO, fmt, label, place, rnd, setSeed, textEl, wpx, type El, type G, type Win, tr,
} from "../core";
import type { StoryDef } from "../story";
import { fitLabel } from "./helpers-a";

// S4c (approved): down the street. One tower per repo, #last on the left, #1 at the end; each
// lights up as the camera reaches it, #1's light climbs and the camera rides it. Close counts
// carry #2's roof across to #1 with the gap in commits.

const ACCENTS = [LIME, "#5ec8f0", "#f27ab8", "#f59a3c", CREAM];
const BASE = 560;
const U7 = 7;
const MAXSIGN = 150;

/** A name in at most two lines of `maxW`: split at - _ . when it can, else cut with "..". */
export function nameLines(name: string, maxW: number, size = 12, spacing = 0): string[] {
  const w = (x: string) => wpx(textEl(x, size, 0, CREAM, { spacing }));
  if (w(name) <= maxW) return [name];
  let best: [string, string] | null = null;
  for (let i = 0; i < name.length - 1; i++) {
    if (!"-_.".includes(name[i])) continue;
    const a = name.slice(0, i + 1), b = name.slice(i + 1);
    if (w(a) <= maxW && w(b) <= maxW && (!best || Math.abs(a.length - b.length) < Math.abs(best[0].length - best[1].length))) best = [a, b];
  }
  if (best) return best;
  let k = name.length;
  while (k > 1 && w(name.slice(0, k)) > maxW) k--;
  let rest = name.slice(k);
  if (w(rest) > maxW) {
    while (rest.length > 1 && w(rest + "..") > maxW) rest = rest.slice(0, -1);
    rest += "..";
  }
  return [name.slice(0, k), rest];
}

interface Tower {
  rank: number;
  color: string;
  x: number;
  w: number;
  h: number;
  floors: number;
  wins: Win[];
  nm: El[];
  num: El;
  rk: El;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

// Heights follow the commits, measured against #2 so the small ones still step up;
// #1 keeps its real height up to the sky's limit.
function streetOf(repos: { name: string; n: number }[]): Tower[] {
  setSeed(11);
  const BW = 92, GAP = 170, H2 = 230;
  const ref = Math.max(1, repos.length > 1 ? repos[1].n : repos[0].n);
  const k = H2 / ref;
  return repos
    .map((r, i) => ({ r, rank: i + 1, color: ACCENTS[i % ACCENTS.length] }))
    .reverse()
    .map(({ r, rank, color }, i) => {
      const x = 60 + i * GAP;
      const h = Math.max(5 * U7 + 3, Math.min(2000, r.n * k));
      const floors = Math.floor((h - 3) / U7);
      const wins: Win[] = [];
      const per = Math.floor((BW - 4) / 6);
      for (let f = 0; f < floors; f++) for (let c = 0; c < per; c++) wins.push({ dx: 3 + c * 6 + (BW - 4 - per * 6) / 2, f, ph: rnd() * 6, sp: 0.3 + rnd() * 1.1 });
      const lines = nameLines(r.name, MAXSIGN - 24);
      const nmRaw = lines.map((l) => textEl(l, 12, 0, CREAM));
      const numRaw = textEl(fmt(r.n), 16, 0, LIME);
      const sw = Math.min(MAXSIGN, Math.max(...nmRaw.map(wpx), wpx(numRaw)) + 24);
      const sh = 20 + lines.length * 18 + 16;
      const cx = x + BW / 2, roof = BASE - h, sy = roof - sh - 10;
      const nm = nmRaw.map((e, j) => place(e, { cx, top: sy + 10 + j * 18 }));
      const num = place(numRaw, { cx, top: sy + 10 + lines.length * 18 + 2 });
      const rk = place(textEl(`#${rank}`, 12, 0, MUTED), { cx, top: sy - 18 });
      return { rank, color, x, w: BW, h, floors, wins, nm, num, rk, sx: cx - sw / 2, sy, sw, sh };
    });
}

// A tower in the month city's look. lit: share of floors lit from the bottom; after that they blink.
function tower(g: G, o: Tower, t: number, lit: number) {
  const S = PX.S;
  g.fillStyle = BODY;
  g.fillRect(o.x * S, (BASE - o.h) * S, o.w * S, o.h * S);
  for (const w of o.wins) {
    const on = (w.f + 0.5) / o.floors < lit && (lit < 1 || Math.sin(t * w.sp + w.ph) > -0.1);
    g.fillStyle = on ? LIME : DIM;
    g.fillRect((o.x + w.dx) * S, (BASE - (w.f + 1) * U7 + 2) * S, 3 * S, 3 * S);
  }
}

// The sign on the roof: panel, name (1-2 lines), commits, rank above. on: 0/1 (neon flicker).
function sign(g: G, o: Tower, on: number) {
  const S = PX.S;
  const cx = o.x + o.w / 2, roof = BASE - o.h;
  g.fillStyle = BORDER;
  g.fillRect((cx - 1) * S, (roof - 10) * S, 3 * S, 10 * S);
  g.fillStyle = RAISED;
  g.fillRect(o.sx * S, o.sy * S, o.sw * S, o.sh * S);
  g.strokeStyle = on > 0.5 ? o.color : BORDER;
  g.lineWidth = 3 * S;
  g.strokeRect(o.sx * S, o.sy * S, o.sw * S, o.sh * S);
  if (on > 0.5) {
    o.nm.forEach((e) => e.real(g));
    o.num.real(g);
  }
  o.rk.real(g);
}
const flick = (a: number) => (a < 0 ? 0 : a < 0.08 ? 1 : a < 0.16 ? 0 : a < 0.22 ? 1 : a < 0.3 ? 0.2 : 1);

export const repos: StoryDef = {
  id: "repos",
  when: (v) => v.repos.length > 0,
  make({ v }) {
    const S = PX.S;
    const rs = v.repos;
    const list = streetOf(rs), n = list.length, last = list[n - 1];
    const ROOM = W - 2 * MARGIN;
    // Captions: "98% of your commits" / "went into git-city" (the name drops to its own lines when long).
    const c1 = fitLabel(n === 1 ? tr("All your commits", "Todos os seus commits") : tr(`${v.topRepoShare}% of your commits`, `${v.topRepoShare}% dos seus commits`), [16, 12], CREAM, { top: 96 });
    const into = textEl(tr("went into ", "foram para "), 16, 0, MUTED, { spacing: 1 });
    const nm = textEl(rs[0].name, 16, 0, LIME, { spacing: 1 });
    const SP = 10; // the word space (the trailing one isn't drawn)
    let caps: El[];
    if (wpx(into) + SP + wpx(nm) <= ROOM) {
      const x0 = (W - wpx(into) - SP - wpx(nm)) / 2;
      caps = [c1, place(into, { left: x0, top: c1.bottom + 10 }), place(nm, { left: x0 + wpx(into) + SP, top: c1.bottom + 10 })];
    } else {
      const c2 = label(tr("went into", "foram para"), 16, MUTED, { top: c1.bottom + 10 });
      let top = c2.bottom + 10;
      const n3 = nameLines(rs[0].name, ROOM, 12, 1).map((l) => {
        const p = label(l, 12, LIME, { top });
        top = p.bottom + 6;
        return p;
      });
      caps = [c1, c2, ...n3];
    }
    const capBottom = Math.max(...caps.map((c) => c.bottom));
    const STOP = 0.6, MOVE = 0.55, T0 = 0.3, LIGHT = 0.45;
    const arrive = (i: number) => T0 + i * (STOP + MOVE);
    // How far up the camera has to look so #1's sign clears the captions.
    const signTop = BASE - last.h - last.sh - 28;
    const lift = Math.max(0, capBottom + 36 - signTop);
    const CLIMB = lift > 0 ? Math.min(2.4, 0.8 + lift / 900) : LIGHT;
    const tEnd = arrive(n - 1) + CLIMB;
    const close = n > 1 && rs[0].n < rs[1].n * 1.5;
    const prev = n > 1 ? list[n - 2] : last;
    const gap = rs[0].n - (rs[1]?.n ?? 0);
    const diff = place(textEl(gap > 0 ? `+${fmt(gap)}` : tr("tied", "empate"), 12, 0, LIME), { left: last.x + last.w + 12, cy: BASE - prev.h });

    return {
      draw(g, t) {
        let cx = list[0].x + list[0].w / 2;
        for (let i = 1; i < n; i++) cx += (list[i].x - list[i - 1].x) * easeIO(clamp((t - arrive(i) + MOVE) / MOVE));
        // The light climbs #1 and the camera rides it.
        const climb = clamp((t - arrive(n - 1)) / CLIMB);
        const up = lift * easeIO(climb);
        g.save();
        g.translate((W / 2 - cx) * S, up * S);
        g.fillStyle = RAISED;
        g.fillRect(-W * S, BASE * S, 3000 * S, 400 * S);
        g.fillStyle = BORDER;
        g.fillRect(-W * S, BASE * S, 3000 * S, 3 * S);
        list.forEach((o, i) => {
          const isLast = i === n - 1;
          const lit = isLast ? climb : clamp((t - arrive(i)) / LIGHT);
          tower(g, o, t, lit);
          sign(g, o, flick(t - arrive(i) - (isLast ? CLIMB - 0.1 : LIGHT - 0.1)));
        });
        // Close race: #2's roof carried across to #1, and the gap in commits.
        if (close) {
          const d = clamp((t - tEnd) / 0.5), y = BASE - prev.h;
          const x1 = prev.x, x2 = prev.x + (last.x + last.w + 8 - prev.x) * d;
          g.fillStyle = MUTED;
          for (let x = x1; x < x2; x += 8) g.fillRect(x * S, y * S, 4 * S, 2 * S);
          if (d >= 1) diff.real(g);
        }
        g.restore();
        const a = t - tEnd - (close ? 0.9 : 0.3);
        if (a > 0) {
          g.globalAlpha = clamp(a / 0.3);
          caps.forEach((c) => c.real(g));
          g.globalAlpha = 1;
        }
      },
    };
  },
};
