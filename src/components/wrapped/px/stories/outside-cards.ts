import { CREAM, MUTED, TEXT_EDGE, W, cutTo, fmt, tr } from "../core";
import { foot, type Card } from "../cards";
import type { View } from "../view";
import { MAXW, RIGHT, cardLabel, face, fitIn, framedFace, rect, statRow, text } from "./card-kit";

// #28 Outside's share cards. Why people post it: their code got into a repo someone else owns, often a
// bigger one than their own. That's open source credibility, so the repo and its owner lead; the data
// counts the dev's commits there, and the repo's own stars back it up.

type Out = NonNullable<NonNullable<View["x"]>["outside"]>;
type Repo = Out["repos"][number];

// ─── 1. Repo: the owner's avatar, the repo, my commits and its stars ─────────────────

function repoCard(r: Repo): Card {
  const f = face(r.ownerAvatar);
  return {
    id: "outside-repo",
    get name() {
      return "Repo";
    },
    ready: f.ready,
    draw(g, { v, acc }) {
      const L = cardLabel(tr(`Commits outside my repos, ${v.year}`, `Commitei fora de casa em ${v.year}`), acc);
      L.draw(g);
      const FS = 144;
      const ns = fitIn(r.name, MAXW, [40, 32, 24, 16], "hero");
      const blockH = FS + 32 + ns + 14 + 12 + 40 + 32;
      const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
      framedFace(g, f.img, W / 2 - FS / 2, y0, FS, CREAM, 4, 32);
      const t = text(cutTo(r.name, ns, MAXW, "hero"), ns, CREAM, { top: y0 + FS + 32 }, "hero");
      t.draw(g);
      const o = text(cutTo(tr(`by ${r.owner}`, `de ${r.owner}`), 12, MAXW, "bold"), 12, acc, { top: t.bottom + 14 }, "bold");
      o.draw(g);
      statRow(g, o.bottom + 40, [[tr("MY COMMITS", "MEUS COMMITS"), fmt(r.commits)], [tr("REPO STARS", "ESTRELAS DO REPO"), fmt(r.stars)]], CREAM);
      foot(g, acc);
    },
  };
}

// ─── 2. List: every outside repo with my commits, the most first ─────────────────────

function listCard(o: Out): Card {
  const rows = o.repos.slice(0, 6);
  const fs = rows.map((r) => face(r.ownerAvatar));
  return {
    id: "outside-list",
    get name() {
      return tr("List", "Lista");
    },
    ready: Promise.all(fs.map((f) => f.ready)),
    draw(g, { v, acc }) {
      const L = cardLabel(tr(`Outside my repos, ${v.year}`, `Fora dos meus repos, ${v.year}`), acc, { left: TEXT_EDGE });
      L.draw(g);
      const RH = 48, num = fmt(o.n);
      const m = text(num, 96, CREAM, { top: 0, left: 0 }, "hero");
      const more = o.n - rows.length;
      const blockH = m.bottom - m.top + 16 + 12 + 32 + 20 + rows.length * RH + (more > 0 ? 20 : 0) - 16;
      const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
      const n = text(num, 96, CREAM, { top: y0 - m.top, left: TEXT_EDGE }, "hero");
      n.draw(g);
      text(o.n === 1 ? "REPO" : "REPOS", 24, acc, { top: n.bottom - 19, left: n.right + 12 }, "bold").draw(g);
      const sub = text(tr("from other people, with my commits", "de outras pessoas, com commits meus"), 12, CREAM, { top: n.bottom + 16, left: TEXT_EDGE });
      sub.draw(g);
      const hy = sub.bottom + 32;
      text("REPO", 8, MUTED, { top: hy, left: TEXT_EDGE }, "bold").draw(g);
      text(tr("MY COMMITS", "MEUS COMMITS"), 8, MUTED, { top: hy, right: RIGHT }, "bold").draw(g);
      rows.forEach((r, i) => {
        const y = hy + 20 + i * RH;
        rect(g, TEXT_EDGE, y - 8, MAXW, 1, "#2a2a30");
        framedFace(g, fs[i].img, TEXT_EDGE, y, 28, i === 0 ? acc : "#2a2a30", 1, 12);
        const c = text(fmt(r.commits), 16, i === 0 ? acc : CREAM, { top: y + 6, right: RIGHT }, "bold");
        c.draw(g);
        const room = c.left - TEXT_EDGE - 40 - 12;
        text(cutTo(r.name, 12, room, "bold"), 12, CREAM, { top: y + 2, left: TEXT_EDGE + 40 }, "bold").draw(g);
        text(cutTo(r.owner, 8, room), 8, MUTED, { top: y + 20, left: TEXT_EDGE + 40 }).draw(g);
      });
      if (more > 0) text(tr(`and ${fmt(more)} more`, `e mais ${fmt(more)}`), 8, MUTED, { top: hy + 20 + rows.length * RH - 4, left: TEXT_EDGE }).draw(g);
      foot(g, acc);
    },
  };
}

// ─── 3. Count: my PRs (or commits) in the top repo, one square each ──────────────────

function countCard(r: Repo): Card {
  return {
    id: "outside-count",
    get name() {
      return r.prs ? "PRs" : "Commits";
    },
    draw(g, { v, acc }) {
      const L = cardLabel(tr(`My ${v.year} in ${r.name}`, `Meu ${v.year} no ${r.name}`), acc, { left: TEXT_EDGE });
      L.draw(g);
      const n = r.prs || r.commits;
      const noun = r.prs ? (n === 1 ? "PR" : "PRs") : n === 1 ? "COMMIT" : "COMMITS";
      const line = r.prs ? tr(`opened by me in ${r.owner}'s repo`, `que abri no repo de ${r.owner}`) : tr(`of mine in ${r.owner}'s repo`, `meus no repo de ${r.owner}`);
      // One square per PR, 10 a row, up to 50.
      const shown = Math.min(n, 50), C = 20, G = 8, rows = Math.ceil(shown / 10);
      const m = text(fmt(n), 96, CREAM, { top: 0, left: 0 }, "hero");
      const blockH = m.bottom - m.top + 16 + 12 + 40 + rows * (C + G) - G + (n > shown ? 24 : 0);
      const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
      const t = text(fmt(n), 96, CREAM, { top: y0 - m.top, left: TEXT_EDGE }, "hero");
      t.draw(g);
      text(noun, 24, acc, { top: t.bottom - 19, left: t.right + 12 }, "bold").draw(g);
      const c = text(cutTo(line, 12, MAXW), 12, CREAM, { top: t.bottom + 16, left: TEXT_EDGE });
      c.draw(g);
      for (let i = 0; i < shown; i++) rect(g, TEXT_EDGE + (i % 10) * (C + G), c.bottom + 40 + Math.floor(i / 10) * (C + G), C, C, acc);
      if (n > shown) text(tr(`+${fmt(n - shown)} more`, `+${fmt(n - shown)}`), 8, MUTED, { top: c.bottom + 40 + rows * (C + G) + 4, left: TEXT_EDGE }).draw(g);
      foot(g, acc);
    },
  };
}

// ─── 4. Split: my contributions at home and away, one bar ────────────────────────────

function splitCard(o: Out): Card {
  return {
    id: "outside-split",
    get name() {
      return tr("Home and away", "Casa e fora");
    },
    draw(g, { v, acc }) {
      const away = o.repos.reduce((a, r) => a + r.commits + r.prs, 0);
      const home = Math.max(0, v.total - away);
      const L = cardLabel(tr(`My contributions in ${v.year}`, `Minhas contribuições em ${v.year}`), acc, { left: TEXT_EDGE });
      L.draw(g);
      const m = text(fmt(away), 96, CREAM, { top: 0, left: 0 }, "hero");
      const BH = 48, blockH = m.bottom - m.top + 16 + 12 + 40 + BH + 24 + 32;
      const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
      const t = text(fmt(away), 96, CREAM, { top: y0 - m.top, left: TEXT_EDGE }, "hero");
      t.draw(g);
      const c = text(tr(`in other people's repos, ${o.n === 1 ? "1 repo" : `${o.n} repos`}`, `em repos de outras pessoas, ${o.n === 1 ? "1 repo" : `${o.n} repos`}`), 12, acc, { top: t.bottom + 16, left: TEXT_EDGE });
      c.draw(g);
      // The bar: home in a dim tone, away in the accent, away never thinner than 4.
      const by = c.bottom + 40, aw = Math.max(4, Math.round((MAXW * away) / Math.max(1, home + away)));
      rect(g, TEXT_EDGE, by, MAXW - aw - 4, BH, "#2a2a30");
      rect(g, RIGHT - aw, by, aw, BH, acc);
      statRow(g, by + BH + 24, [[tr("MY REPOS", "MEUS REPOS"), fmt(home)], [tr("OTHER PEOPLE'S", "DOS OUTROS"), fmt(away)]], CREAM);
      foot(g, acc);
    },
  };
}

export const outsideCards = (v: View): Card[] => {
  const o = v.x?.outside;
  if (!o || o.n < 1) return [];
  return [repoCard(o.repos[0]), countCard(o.repos[0]), ...(o.n >= 2 ? [listCard(o)] : []), splitCard(o)];
};
