import {
  CREAM, LIME, MARGIN, MUTED, PX, SAFE_T, W,
  cityLayout, cutTo, drawCity, fmt, imageEl, label, place, rnd, setSeed, textEl, valueEl, wideCheck, wpx,
  type El, type G,
} from "../core";
import type { StoryDef } from "../story";
import { faceSrc, fitLabel, plural } from "./helpers-a";

// Story 9 (approved): the year on one card. It prints top to bottom, then Share and Save show.
// The screen is the share image (9:16): every line sits between y 83 and 527; the city and the
// buttons live in the covered bottom.

export const summary: StoryDef = {
  id: "summary",
  make(ctx) {
    const { v } = ctx;
    const src = faceSrc(ctx.img);
    // header: photo + handle, then the lockup
    const nm = textEl(cutTo("@" + v.login, 12, W - 2 * MARGIN - 32), 12, 0, MUTED);
    const nw = wpx(nm), x0 = (W - (24 + 8 + nw)) / 2;
    const photo = imageEl(src, x0, SAFE_T + 10, 24);
    photo.real = (g: G) => {
      g.imageSmoothingEnabled = true;
      g.drawImage(src, x0 * PX.S, (SAFE_T + 10) * PX.S, 24 * PX.S, 24 * PX.S);
    };
    place(nm, { left: x0 + 32, cy: SAFE_T + 22 });
    const yr = label(`${v.year} Wrapped`, 20, CREAM, { top: SAFE_T + 50 });
    // hero
    const hero = fitLabel(fmt(v.total), [48, 40, 32], LIME, { top: yr.bottom + 34 });
    const heroL = label(plural(v.total, "contribution", "contributions"), 12, MUTED, { top: hero.bottom + 12 });
    // grid: 2 columns x 3 rows
    const rows: [string, string][] = [
      ["Best month", v.sum.bestMonth], ["Top repo", v.sum.topRepo],
      ["Language", v.sum.language], ["Streak", v.sum.streak],
      ["Coding day", v.sum.codingDay], ["Active days", v.sum.activeDays],
    ];
    const COLW = (W - 2 * MARGIN - 16) / 2, GX = [MARGIN, MARGIN + COLW + 16], GY = heroL.bottom + 40, ROWP = 52;
    const cells = rows.map(([l, val], i) => {
      const x = GX[i % 2], y = GY + Math.floor(i / 2) * ROWP;
      const c = { lab: place(textEl(l, 12, 0, MUTED), { left: x, top: y }), val: place(valueEl(val, COLW), { left: x, top: y + 18 }) };
      wideCheck(l, c.lab);
      wideCheck(val, c.val);
      return c;
    });
    const parts: { els: El[] }[] = [{ els: [photo, nm] }, { els: [yr] }, { els: [hero, heroL] }, ...cells.map((c) => ({ els: [c.lab, c.val] }))];

    // buttons (not part of the image)
    const share = document.createElement("div");
    share.className = "share";
    const main = document.createElement("button");
    main.className = "main";
    main.textContent = "Share";
    const alt = document.createElement("button");
    alt.className = "alt";
    alt.textContent = "Save";
    share.append(main, alt);
    const stop = (e: Event) => e.stopPropagation();
    for (const [btn, act] of [[main, ctx.openShare], [alt, ctx.saveSummary]] as const) {
      btn.addEventListener("pointerdown", stop);
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        act();
      });
    }
    ctx.host.appendChild(share);

    // Reveal: each piece materialises pixel by pixel (a dither dissolve), top to bottom in a quick
    // rhythm; the big number takes longer, so it lands as the beat of the screen.
    setSeed(61);
    parts.forEach((p) => p.els.forEach((e) => e.px.forEach((q) => (q.r = rnd()))));
    const T0 = 0.3;
    let at = T0;
    const beats = parts.map((p, i) => {
      const dur = i === 2 ? 0.7 : 0.32;
      const bt = { ...p, at, dur };
      at += i === 2 ? 0.55 : 0.14;
      return bt;
    });
    const DONE = Math.max(...beats.map((b) => b.at + b.dur));
    const blds = cityLayout(v.months), STREET9 = 566;

    return {
      draw(g, t) {
        // the city sits in the covered bottom, lit once the card is printed; the street is wider here
        // so the buttons stand on it, under the city, never over the buildings
        const printed = t > DONE;
        drawCity(g, t, blds, () => (printed ? { blink: true } : { on: 0 }), { ground: STREET9 });
        beats.forEach((b) => {
          const k = (t - b.at) / b.dur;
          if (k <= 0) return;
          if (k >= 1) {
            b.els.forEach((e) => e.real(g));
            return;
          }
          b.els.forEach((e) =>
            e.px.forEach((q) => {
              if ((q.r ?? 0) < k) {
                g.fillStyle = q.color || CREAM;
                g.fillRect(q.x, q.y, q.s, q.s);
              }
            }),
          );
        });
        if (t > DONE + 0.4 && !share.classList.contains("on")) share.classList.add("on");
      },
      dispose() {
        share.remove();
      },
    };
  },
};
