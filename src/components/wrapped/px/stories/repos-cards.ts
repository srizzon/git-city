import { BORDER, CREAM, MUTED, TEXT_EDGE, W, cutTo, fmt, tr } from "../core";
import { foot, type Card } from "../cards";
import type { View } from "../view";
import { MAXW, RIGHT, cardLabel, fitIn, framedFace, pctSign, rect, text, widthOf } from "./card-kit";

// #11 Top repo's share cards. Why people post it: it's "my #1 song" for code, the project they lived
// in this year, and posting it is free promotion for the repo. Every card names it; the commits back it.

const commits = (n: number) => `${fmt(n)} ${n === 1 ? "commit" : "commits"}`;

// ─── 1. Name: the repo's name huge, its commits under it ───────────────

const folderCard: Card = {
  id: "repos-folder",
  get name() {
    return tr("Folder", "Pasta");
  },
  draw(g, { v, acc }) {
    const r = v.repos[0];
    const L = cardLabel(tr(`My #1 repo of ${v.year}`, `Meu repo nº 1 de ${v.year}`), acc);
    L.draw(g);
    // The repo's name is the hero (posting it promotes the repo); the commits back it.
    const ns = fitIn(r.name, MAXW, [56, 48, 40, 32, 24, 16], "hero");
    const m = text(r.name, ns, CREAM, { top: 0 }, "hero");
    const cs = commits(r.n).toUpperCase();
    const blockH = m.bottom - m.top + 24 + 24;
    const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
    const n = text(cutTo(r.name, ns, MAXW, "hero"), ns, CREAM, { top: y0 - m.top }, "hero");
    n.draw(g);
    text(cs, fitIn(cs, MAXW, [24, 20, 16], "bold"), acc, { top: n.bottom + 24 }, "bold").draw(g);
    foot(g, acc);
  },
};

// ─── 2. Top 3: the podium list, #1 big, #2 and #3 under it ───────────────────────────

const topCard: Card = {
  id: "repos-top",
  get name() {
    return "Top 3";
  },
  draw(g, { v, acc }) {
    const L = cardLabel(tr(`My top repos of ${v.year}`, `Meus top repos de ${v.year}`), acc);
    L.draw(g);
    const rs = v.repos.slice(0, 3);
    const blockH = 58 + 40 + (rs.length - 1) * 56 - 16;
    let y = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
    rs.forEach((r, i) => {
      if (i === 0) {
        const rk = text("1", 72, acc, { top: y, left: TEXT_EDGE }, "hero");
        rk.draw(g);
        const room = RIGHT - rk.right - 16;
        const ns = fitIn(r.name, room, [32, 24, 16], "hero");
        const nm = text(cutTo(r.name, ns, room, "hero"), ns, CREAM, { top: y + 8, left: rk.right + 16 }, "hero");
        nm.draw(g);
        text(commits(r.n), 12, acc, { top: nm.bottom + 12, left: rk.right + 16 }, "bold").draw(g);
        y = rk.bottom + 40;
        rect(g, TEXT_EDGE, y - 20, MAXW, 1, BORDER);
        return;
      }
      const rk = text(String(i + 1), 32, MUTED, { top: y, left: TEXT_EDGE }, "hero");
      rk.draw(g);
      const room = RIGHT - TEXT_EDGE - 56;
      const nm = text(cutTo(r.name, 16, room, "bold"), fitIn(r.name, room, [16, 12], "bold"), CREAM, { top: y, left: TEXT_EDGE + 56 }, "bold");
      nm.draw(g);
      text(commits(r.n), 12, CREAM, { top: nm.bottom + 10, left: TEXT_EDGE + 56 }, "bold").draw(g);
      y += 56;
    });
    foot(g, acc);
  },
};

// ─── 3. Slice: the #1 repo's share of the top five as a pie ──────────────────────────

const pieCard: Card = {
  id: "repos-pie",
  get name() {
    return tr("Slice", "Fatia");
  },
  draw(g, { v, acc }) {
    const r = v.repos[0];
    const share = Math.max(1, Math.min(100, Math.round(v.topRepoShare)));
    const L = cardLabel(tr("Where my commits went", "Pra onde foram meus commits"), acc);
    L.draw(g);
    const R = 104, blockH = 2 * R + 40 + 56 + 16 + 12 + 8 + 12;
    const y0 = Math.round(L.bottom + (488 - L.bottom - blockH) / 2);
    const cx = W / 2, cy = y0 + R;
    // The pie on a 4-unit grid: a cell is in the slice when its angle from 12 o'clock is under the share.
    for (let y = -R; y < R; y += 4)
      for (let x = -R; x < R; x += 4) {
        const px = x + 2, py = y + 2;
        if (px * px + py * py > R * R) continue;
        const a = (Math.atan2(px, -py) + Math.PI * 2) % (Math.PI * 2);
        rect(g, cx + x, cy + y, 4, 4, a / (Math.PI * 2) < share / 100 ? acc : "#24242b");
      }
    const pv = String(share);
    const pw = widthOf(pv, 56, "hero");
    const n = text(pv, 56, CREAM, { top: cy + R + 40, left: W / 2 - (pw + 8 + 40) / 2 }, "hero");
    n.draw(g);
    pctSign(g, n.right + 8, n.bottom, 8, CREAM);
    // Two fixed lines so "top 5" never splits; the repo's name shrinks or cuts to fit the second.
    const l1 = tr("of my top 5 repos' commits", "dos commits do meu top 5");
    const l2 = tr(`went to ${r.name}`, `foram pro ${r.name}`);
    const s2 = fitIn(l2, MAXW, [12, 8], "bold");
    const a = text(l1, 12, acc, { top: n.bottom + 16 }, "bold");
    a.draw(g);
    text(cutTo(l2, s2, MAXW, "bold"), s2, acc, { top: a.bottom + 8 }, "bold").draw(g);
    foot(g, acc);
  },
};

// ─── 4. On repeat: a now-playing screen, the repo as the track, commits as plays ─────

const playingCard: Card = {
  id: "repos-playing",
  get name() {
    return tr("On repeat", "No repeat");
  },
  draw(g, { v, img, acc }) {
    const r = v.repos[0];
    const L = cardLabel(tr(`On repeat all ${v.year}`, `No repeat o ${v.year} inteiro`), acc);
    L.draw(g);
    // Cover: the folder on the accent, the dev's face as the artist photo in its corner.
    const CS = 200, CX = W / 2 - CS / 2, CY = L.bottom + 32;
    // Cover art: the dev's face, framed in the accent.
    framedFace(g, img, CX, CY, CS, acc, 4, 32);
    const TX = TEXT_EDGE + 20, room = MAXW - 40;
    const ns = fitIn(r.name, room, [24, 20, 16], "bold");
    const t = text(cutTo(r.name, ns, room, "bold"), ns, CREAM, { top: CY + CS + 24, left: TX }, "bold");
    t.draw(g);
    text(`@${cutTo(v.login, 12, room, "bold")}`, 12, acc, { top: t.bottom + 12, left: TX }, "bold").draw(g);
    // The scrubber: almost at the end, the commits as the time.
    const SY = t.bottom + 48, SW = room;
    rect(g, TX, SY, SW, 4, "#2a2a30");
    rect(g, TX, SY, Math.round(SW * 0.86), 4, acc);
    rect(g, TX + Math.round(SW * 0.86) - 4, SY - 4, 12, 12, CREAM);
    text(tr("Jan", "Jan"), 12, CREAM, { top: SY + 16, left: TX }, "bold").draw(g);
    text(commits(r.n), 12, CREAM, { top: SY + 16, right: TX + SW }, "bold").draw(g);
    foot(g, acc);
  },
};

export const reposCards = (v: View): Card[] => (v.repos[0] ? [folderCard, topCard, ...(v.topRepoShare > 0 ? [pieCard] : []), playingCard] : []);
