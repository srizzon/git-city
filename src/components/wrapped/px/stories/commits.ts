import { BORDER, CREAM, LIME, MARGIN, MUTED, PX, W, clamp, easeIO, fadeText, outBack, fmt, label, tr, type El, type G } from "../core";
import { drawTower, makeTower, neon, skyline, sparks, stars, street } from "../scene";
import type { StoryDef } from "../story";
import type { CommitView } from "../view";
import { fitLabel } from "./helpers-a";
import { clean, panel, stack, typer, wrapLines } from "./helpers-c";

// The commits chapter: the year's first commit, its latest, and the vibe check (AI signatures,
// agent files, the biggest commit). Each one is a terminal the message types into.

const GROUND_F = 556; // the street in the final frame
const SIGN_BOTTOM = 418;

/**
 * A dated commit on a rooftop billboard. The shot opens close on the foot of a dark tower,
 * pulls back while its windows light floor by floor, then the billboard on the roof flickers on
 * and the message types in. `last` opens on the finished city and pulls back further.
 */
function commitScene(c: CommitView, head: string, punch: string, last: boolean) {
  const h = label(head, 16, MUTED, { top: 96 });
  const date = fitLabel(c.date, [48, 40, 32], LIME, { top: h.bottom + 16 });
  const time = label(tr(`at ${c.time}`, `às ${c.time}`), 16, CREAM, { top: date.bottom + 12 });
  const msg = clean(c.message) || "...";
  const SIGN_X = MARGIN - 6, SIGN_W = W - 2 * (MARGIN - 6);
  const lines = wrapLines(`"${msg}"`, 16, SIGN_W - 28, 3);
  // Lay the sign out from its bottom up.
  const repo = label(c.repo, 12, MUTED, { bottom: SIGN_BOTTOM - 14 });
  let y = repo.box.y / PX.S - 14;
  const els = lines
    .slice()
    .reverse()
    .map((l) => {
      const e = label(l, 16, CREAM, { bottom: y });
      y = e.box.y / PX.S - 10;
      return e;
    })
    .reverse();
  const cmd = label("$ git commit -m", 12, MUTED, { bottom: y - 4 });
  const signTop = Math.max(time.bottom + 18, cmd.box.y / PX.S - 14);
  const end = label(punch, 12, CREAM, { cy: GROUND_F + 42 });
  // The tower under the billboard and the city around it.
  const main = makeTower(W / 2 - 60, 120, GROUND_F - SIGN_BOTTOM - 12, 7);
  const city = skyline(last ? 23 : 21, [[main.x - 6, main.x + main.w + 6]], { minH: 40, maxH: 170, from: last ? -260 : -30, to: last ? W + 260 : W + 30 });
  const sky = stars(last ? 4 : 3, 260);
  const zap = sparks(9, [{ x: SIGN_X, y: signTop }, { x: SIGN_X + SIGN_W, y: signTop }, { x: W / 2, y: signTop }]);
  // Timeline.
  const Z0 = last ? 0.2 : 0.3, ZD = last ? 2.2 : 2.0;
  const ON = last ? 0.4 : Z0 + ZD + 0.5;
  const type = typer(els, lines.map((l) => l.length), ON + 0.5, 26);
  const cam = (t: number) => {
    const k = easeIO(clamp((t - Z0) / ZD));
    return last ? 1 - 0.28 * k : 2.4 + (1 - 2.4) * k;
  };
  return (g: G, t: number) => {
    const S = PX.S;
    sky(g, t);
    const z = cam(t);
    const lit = last ? 1 : clamp((t - Z0) / ZD);
    g.save();
    g.translate((W / 2) * S, GROUND_F * S);
    g.scale(z, z);
    g.translate(-(W / 2) * S, -GROUND_F * S);
    for (const o of city) drawTower(g, o, GROUND_F, t, { lit: last ? 1 : Math.min(1, lit * 1.4), blink: true });
    drawTower(g, main, GROUND_F, t, { lit, blink: lit >= 1 });
    // The billboard: legs on the roof, the panel, its neon edge.
    const roof = GROUND_F - main.h;
    g.fillStyle = BORDER;
    g.fillRect((W / 2 - 50) * S, SIGN_BOTTOM * S, 4 * S, (roof - SIGN_BOTTOM) * S);
    g.fillRect((W / 2 + 46) * S, SIGN_BOTTOM * S, 4 * S, (roof - SIGN_BOTTOM) * S);
    // The billboard drops onto its legs once the camera has pulled back, then flickers on.
    const DROP = ON - 0.45;
    if (last || t > DROP) {
      const off = last ? 0 : (1 - outBack(clamp((t - DROP) / 0.35))) * -70;
      g.save();
      g.translate(0, off * S);
      const n = neon(t - ON);
      panel(g, SIGN_X, signTop, SIGN_W, SIGN_BOTTOM - signTop, n > 0.5 ? LIME : BORDER);
      // The sign's text lives in the world too, so it rides the camera.
      if (n > 0.5) {
        cmd.real(g);
        type.draw(g, t);
        if (t > type.end + 0.1) repo.real(g);
      }
      g.restore();
      zap(g, t - ON);
    }
    street(g, GROUND_F);
    g.restore();
    fadeText(g, h, t, 0.1);
    fadeText(g, date, t, 0.4);
    fadeText(g, time, t, 0.7);
    fadeText(g, end, t, type.end + 0.6, 0.4);
  };
}

export const firstCommit: StoryDef = {
  id: "first-commit",
  when: (v) => !!v.x?.first,
  make({ v }) {
    const draw = commitScene(v.x!.first!, tr("Your year started on", "Seu ano começou em"), tr("Everything after started here.", "Tudo o que veio depois começou aqui."), false);
    return { draw };
  },
};

export const lastCommit: StoryDef = {
  id: "last-commit",
  when: (v) => !!v.x?.last,
  make({ v }) {
    const draw = commitScene(v.x!.last!, tr("Your latest commit", "Seu último commit até agora"), tr(`To be continued in ${v.year + 1}.`, `Continua em ${v.year + 1}.`), true);
    return { draw };
  },
};

// The vibe check: what an AI signed, the agent file, the biggest commit. Up to three blocks.
export const vibe: StoryDef = {
  id: "vibe",
  when: (v) => !!v.x && (v.x.ai.claude + v.x.ai.others > 0 || !!v.x.ai.file || (v.x.biggest?.additions ?? 0) >= 5000),
  make({ v }) {
    const x = v.x!;
    const signed = x.ai.claude + x.ai.others;
    const blocks: { els: El[]; at: number }[] = [];
    const title = label(signed || x.ai.file ? tr("Vibe check", "Vibe check") : tr("Your biggest commit", "Seu maior commit"), 24, LIME, { top: 100 });
    let top = title.bottom + 34;
    const add = (make: (top: number) => El[]) => {
      const els = make(top);
      top = Math.max(...els.map((e) => e.bottom)) + 34;
      blocks.push({ els, at: 0.6 + blocks.length * 1.4 });
    };
    if (signed) {
      add((y) => {
        const n = label(fmt(signed), 40, LIME, { top: y });
        const a = fitLabel(x.ai.claude >= x.ai.others ? tr("commits co-signed by Claude", "commits assinados pelo Claude") : tr("commits co-signed by an AI", "commits assinados por uma IA"), [16, 12], CREAM, { top: n.bottom + 12 });
        const b = fitLabel(x.ai.claude >= x.ai.others ? tr(`"You're absolutely right!"`, `"Você está absolutamente certo!"`) : tr("You brought the vibes.", "Você entrou com a vibe."), [12], MUTED, { top: a.bottom + 10 });
        return [n, a, b];
      });
    }
    if (x.ai.file) {
      add((y) => {
        const a = fitLabel(tr(`Your repo has a ${x.ai.file}.`, `Seu repo tem um ${x.ai.file}.`), [16, 12], CREAM, { top: y });
        const b = fitLabel(tr("Even your code has a boss.", "Até seu código tem chefe."), [12], MUTED, { top: a.bottom + 10 });
        return [a, b];
      });
    }
    const big = x.biggest;
    if (big && big.additions >= 5000 && blocks.length < 3) {
      add((y) => {
        const n = label(`+${fmt(big.additions)}`, signed || x.ai.file ? 32 : 48, LIME, { top: y });
        const a = fitLabel(tr("lines in one commit", "linhas num commit só"), [16, 12], CREAM, { top: n.bottom + 12 });
        const msg = wrapLines(`"${clean(big.message) || "..."}"`, 12, W - 2 * MARGIN, 2);
        const m = stack(msg, 12, MUTED, a.bottom + 10, 6);
        return [n, a, ...m];
      });
    }
    // The joke for the biggest commit lands at the bottom when there's room.
    const tail = big && big.additions >= 50_000 ? fitLabel(tr("Nobody reviewed that.", "Ninguém revisou isso."), [16, 12], CREAM, { bottom: 527 }) : null;
    const tailAt = 0.6 + blocks.length * 1.4 + 0.2;
    const fits = tail && top - 34 + 20 < tail.bottom - 16;
    const room = (tail && fits ? tail.box.y / PX.S - 20 : 527) - (title.bottom + 34);
    const shift = Math.max(0, (room - (top - 34 - title.bottom - 34)) / 2 - 10);
    return {
      draw(g, t) {
        fadeText(g, title, t, 0);
        // The blocks sit in the middle of the room left under the title.
        g.save();
        g.translate(0, shift * PX.S);
        for (const b of blocks) b.els.forEach((e, i) => fadeText(g, e, t, b.at + i * 0.25));
        g.restore();
        if (tail && fits) fadeText(g, tail, t, tailAt, 0.4);
      },
    };
  },
};
