"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ACCENTS, FORMATS, cardsFor, renderCard } from "./px/cards";
import { fontReady, loadAvatar } from "./px/core";
import { loadBayMap, type BayMap } from "./px/bay-map";
import { makeView } from "./px/view";
import type { Example } from "./LiveStory";

// Real devs' cards, drawn here with the same engine the share step uses.

export interface WallPick {
  login: string;
  cards: string[]; // first one this dev has wins
  accent: number;
}

interface Drawn {
  login: string;
  src: string;
  name: string;
}

// Feed size (4:5): the story size leaves the wall half empty.
const F = FORMATS.find((f) => f.id === "post")!;

export default function CardWall({ examples, picks }: { examples: Example[]; picks: WallPick[] }) {
  const [drawn, setDrawn] = useState<Drawn[]>([]);

  useEffect(() => {
    let live = true;
    (async () => {
      await fontReady();
      const map: BayMap | null = await loadBayMap().catch(() => null);
      const out: Drawn[] = [];
      for (const p of picks) {
        const ex = examples.find((e) => e.data.login.toLowerCase() === p.login.toLowerCase());
        if (!ex) continue;
        const v = makeView(ex.data, ex.city);
        const all = cardsFor(v, !!map);
        const card = p.cards.map((id) => all.find((c) => c.id === id)).find(Boolean) ?? all[0];
        const img = await loadAvatar(ex.data.avatarUrl);
        const src = renderCard(card, { v, img, acc: ACCENTS[p.accent][1], map }, "post", 2).toDataURL();
        out.push({ login: ex.data.login, src, name: card.name });
      }
      if (live) setDrawn(out);
    })();
    return () => {
      live = false;
    };
  }, [examples, picks]);

  if (!drawn.length) {
    return <div className="h-[480px]" aria-hidden />;
  }

  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-8">
      {drawn.map((d, i) => {
        // Two columns on phones: drop an odd last card instead of leaving it alone.
        const orphan = i === drawn.length - 1 && drawn.length % 2 === 1;
        return (
          <Link key={d.login} href={`/wrapped/${d.login}`} className={`group block ${orphan ? "max-sm:hidden" : ""}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={d.src}
              alt={`@${d.login}'s ${d.name} card`}
              width={F.w}
              height={F.h}
              className="w-full border-[3px] border-border transition-colors group-hover:border-cream"
            />
            <p className="mt-2 flex justify-between gap-2 text-[11px] sm:text-xs">
              <span className="truncate text-cream normal-case">@{d.login}</span>
              <span className="shrink-0 text-muted">{d.name}</span>
            </p>
          </Link>
        );
      })}
    </div>
  );
}
