import { CREAM, LANG, LIME, MUTED, W, fadeText, tr } from "../core";
import type { StoryDef } from "../story";
import { fitLabel } from "./helpers-a";
import { ownFace, stack, typer, wrapLines } from "./helpers-c";

// The climax: what dev you were this year. A tease, your face, the type typed in, the joke.

export const devType: StoryDef = {
  id: "dev-type",
  when: (v) => !!v.x,
  make({ v, img }) {
    const ty = v.x!.type;
    const lang = LANG.cur;
    const tease = fitLabel(tr(`And in ${v.year}, you were`, `E em ${v.year}, você foi`), [16, 12], MUTED, { top: 120 });
    const FACE = 72;
    const face = ownFace(img, W / 2 - FACE / 2, tease.bottom + 40, FACE);
    const nameLines = wrapLines(ty.name[lang], 32, W - 56, 2);
    const names = stack(nameLines, 32, LIME, face.bottom + 34, 12);
    const type = typer(names, nameLines.map((l) => l.length), 1.6, 14);
    const lines = wrapLines(ty.line[lang], 16, W - 56, 3);
    const joke = stack(lines, 16, CREAM, names[names.length - 1].bottom + 30, 10);
    return {
      draw(g, t) {
        fadeText(g, tease, t, 0);
        fadeText(g, face, t, 0.8);
        type.draw(g, t);
        joke.forEach((e, i) => fadeText(g, e, t, type.end + 0.5 + i * 0.3, 0.4));
      },
    };
  },
};
