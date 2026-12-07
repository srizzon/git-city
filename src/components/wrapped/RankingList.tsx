"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { getMe } from "@/lib/wrapped-me";
import { track } from "@/lib/wrapped-track";

// The Wrapped ranking as a podium: the top 3 as cards where the number is the hero, the rest as a
// quiet list like /towns. The visitor's own entry is lime; below the list, their place is pinned.

type Lang = "en" | "pt";
export interface RankRow {
  login: string;
  avatar: string;
  contributions: number;
}
export interface MyRank {
  rank: number;
  of: number;
  contributions: number;
  /** The dev right above, for "N more to pass @x". */
  above?: { login: string; contributions: number } | null;
}

const noSub = () => () => {};
export const useWrappedMe = () => useSyncExternalStore(noSub, getMe, () => null);

/** The visitor's place when they're past the rows on screen (null while unknown or not ranked). */
export function useMyRank(me: string | null, shown: RankRow[]): MyRank | null {
  const [mine, setMine] = useState<MyRank | null>(null);
  const idx = me ? shown.findIndex((r) => r.login === me) : -1;
  // Always asked: even when the dev is on screen, the total ("of N") comes from the server.
  useEffect(() => {
    if (!me) return;
    let live = true;
    fetch(`/api/wrapped/rank?login=${encodeURIComponent(me)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: (MyRank & { rank: number | null }) | null) => live && d?.rank && setMine(d))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [me]);
  if (idx >= 0) return { rank: idx + 1, of: mine?.of ?? shown.length, contributions: shown[idx].contributions, above: idx > 0 ? shown[idx - 1] : null };
  return mine;
}

export default function RankingList({ lang, rows, where, lit, ...given }: { lang: Lang; rows: RankRow[]; where: "landing" | "page"; /** The hero passes its own; the ranking page lets the list find them. */ me?: string | null; mine?: MyRank | null; /** A login to light up (the hero's rotating rival). */ lit?: string | null }) {
  const own = useWrappedMe();
  const me = given.me !== undefined ? given.me : own;
  const found = useMyRank(given.mine !== undefined ? null : me, rows);
  const mine = given.mine !== undefined ? given.mine : found;
  const t = (en: string, pt: string) => (lang === "pt" ? pt : en);
  const fmt = (n: number) => n.toLocaleString(lang === "pt" ? "pt-BR" : "en-US");
  const hrefFor = (login: string) => (!me || me === login ? `/wrapped/${login}` : `/wrapped/vs/${me}/${login}`);
  const click = (login: string, rank: number) => () => track("ranking_row_clicked", { where, other: login, rank, is_me: login === me, lang });
  const on = (login: string, rank: number) => login === me || login === lit || (!lit && !me && rank === 1);

  const card = (r: RankRow | undefined, rank: number, big: boolean) =>
    r && (
      <a
        href={hrefFor(r.login)}
        onClick={click(r.login, rank)}
        title={me && me !== r.login ? t(`Compare with @${r.login}`, `Comparar com @${r.login}`) : `@${r.login}`}
        className={`flex flex-col border-[3px] bg-bg-card p-4 transition-colors duration-200 ${big ? "" : "h-full"} ${on(r.login, rank) ? "border-lime" : "border-border hover:border-border-light"}`}
      >
        <div className="flex items-start justify-between gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={r.avatar} alt="" width={big ? 56 : 40} height={big ? 56 : 40} className={`${big ? "h-14 w-14" : "h-10 w-10"} bg-bg-raised`} />
          <span className={`text-sm ${rank === 1 ? "text-lime" : "text-muted"}`}>#{rank}</span>
        </div>
        <p className={`mt-5 leading-none tabular-nums ${big ? "text-5xl" : "text-2xl"} ${rank === 1 || r.login === me ? "text-lime" : "text-cream"}`}>{fmt(r.contributions)}</p>
        <p className="mt-2 truncate text-xs text-muted normal-case">@{r.login}</p>
      </a>
    );

  const line = (r: RankRow, rank: number) => {
    const lime = r.login === me;
    return (
      <li key={r.login}>
        <a href={hrefFor(r.login)} onClick={click(r.login, rank)} className={`flex items-center gap-3 border-[3px] bg-bg-card px-3 py-2 transition-colors duration-200 hover:border-muted ${on(r.login, rank) ? "border-lime" : "border-border"}`}>
          <span className={`w-8 shrink-0 text-right text-xs tabular-nums ${lime ? "text-lime" : "text-muted"}`}>{rank}</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={r.avatar} alt="" width={24} height={24} loading="lazy" className="h-6 w-6 shrink-0 bg-bg-raised" />
          <span className={`min-w-0 flex-1 truncate text-xs normal-case ${lime ? "text-lime" : "text-cream"}`}>@{r.login}</span>
          <span className={`shrink-0 text-xs tabular-nums ${lime ? "text-lime" : "text-cream"}`}>{fmt(r.contributions)}</span>
        </a>
      </li>
    );
  };

  const [a, b, c] = rows;
  const inList = !!me && rows.some((r) => r.login === me);
  return (
    <div className="space-y-2">
      {card(a, 1, true)}
      {(b || c) && (
        <div className="grid grid-cols-2 gap-2">
          {card(b, 2, false)}
          {card(c, 3, false)}
        </div>
      )}
      {rows.length > 3 && <ol className="space-y-1.5 pt-1">{rows.slice(3).map((r, i) => line(r, i + 4))}</ol>}
      {mine && me && !inList && (
        <ol className="space-y-1.5">
          <li className="py-0.5 text-center text-sm text-dim" aria-hidden>
            ···
          </li>
          {line({ login: me, avatar: `https://github.com/${me}.png?size=96`, contributions: mine.contributions }, mine.rank)}
        </ol>
      )}
    </div>
  );
}
