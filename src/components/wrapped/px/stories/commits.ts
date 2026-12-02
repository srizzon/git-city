import { CREAM, LIME, MARGIN, MUTED, PX, W, clamp, fadeText, fmt, label, tr, type El, type G } from "../core";
import type { StoryDef } from "../story";
import type { CommitView } from "../view";
import { fitLabel } from "./helpers-a";
import { clean, panel, stack, typer, wrapLines } from "./helpers-c";

// The commits chapter: the year's first commit, its latest, and the vibe check (AI signatures,
// agent files, the biggest commit). Each one is a terminal the message types into.

const BOX_X = MARGIN, BOX_W = W - 2 * MARGIN;

/** A dated commit typed into a terminal, a line above and a punchline under. */
function commitScene(c: CommitView, head: string, punch: string) {
  const h = label(head, 16, MUTED, { top: 104 });
  const date = fitLabel(c.date, [48, 40, 32], LIME, { top: h.bottom + 18 });
  const time = label(tr(`at ${c.time}`, `às ${c.time}`), 16, CREAM, { top: date.bottom + 14 });
  const msg = clean(c.message) || "...";
  const lines = wrapLines(`"${msg}"`, 16, BOX_W - 36, 3);
  const boxTop = time.bottom + 34;
  const cmd = label("$ git commit -m", 12, MUTED, { top: boxTop + 18 });
  const els = stack(lines, 16, CREAM, cmd.bottom + 16, 10);
  const boxH = els[els.length - 1].bottom - boxTop + 22;
  const repo = label(c.repo, 12, MUTED, { top: boxTop + boxH + 14 });
  const end = fitLabel(punch, [16, 12], CREAM, { bottom: 527 });
  const type = typer(els, lines.map((l) => l.length), 1.3);
  return (g: G, t: number) => {
    fadeText(g, h, t, 0);
    fadeText(g, date, t, 0.3);
    fadeText(g, time, t, 0.6);
    if (t > 0.9) {
      g.globalAlpha = clamp((t - 0.9) / 0.3);
      panel(g, BOX_X, boxTop, BOX_W, boxH);
      cmd.real(g);
      g.globalAlpha = 1;
    }
    type.draw(g, t);
    fadeText(g, repo, t, type.end + 0.1);
    fadeText(g, end, t, type.end + 0.7, 0.4);
  };
}

export const firstCommit: StoryDef = {
  id: "first-commit",
  when: (v) => !!v.x?.first,
  make({ v }) {
    const draw = commitScene(v.x!.first!, tr("Your year started on", "Seu ano começou em"), tr("Everything after started here.", "Tudo o que veio depois começou aqui."));
    return { draw };
  },
};

export const lastCommit: StoryDef = {
  id: "last-commit",
  when: (v) => !!v.x?.last,
  make({ v }) {
    const draw = commitScene(v.x!.last!, tr("Your latest commit", "Seu último commit até agora"), tr(`To be continued in ${v.year + 1}.`, `Continua em ${v.year + 1}.`));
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
