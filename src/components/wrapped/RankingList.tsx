"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { getMe } from "@/lib/wrapped-me";
import { track } from "@/lib/wrapped-track";

// The Wrapped ranking: everyone whose Wrapped was opened, by the contributions it counted.
// The visitor's own row is lime; when they're below the list, their place shows under it.

type Lang = "en" | "pt";
export interface RankRow {
  login: string;
  avatar: string;
  contributions: number;
}
interface Mine {
  rank: number;
  of: number;
  contributions: number;
}

const noSub = () => () => {};

export default function RankingList({ lang, rows, where }: { lang: Lang; rows: RankRow[]; where: "landing" | "page" }) {
  const t = (en: string, pt: string) => (lang === "pt" ? pt : en);
  const fmt = (n: number) => n.toLocaleString(lang === "pt" ? "pt-BR" : "en-US");
  const me = useSyncExternalStore(noSub, getMe, () => null);
  const [mine, setMine] = useState<Mine | null>(null);
  const inList = !!me && rows.some((r) => r.login === me);

  useEffect(() => {
    if (!me || inList) return;
    let live = true;
    fetch(`/api/wrapped/rank?login=${encodeURIComponent(me)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: (Mine & { rank: number | null }) | null) => live && d?.rank && setMine(d))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [me, inList]);

  const max = rows[0]?.contributions || 1;
  const hrefFor = (login: string) => (!me || me === login ? `/wrapped/${login}` : `/wrapped/vs/${me}/${login}`);

  const row = (r: RankRow, rank: number, isMe: boolean) => (
    <a
      key={r.login}
      href={hrefFor(r.login)}
      onClick={() => track("ranking_row_clicked", { where, other: r.login, rank, is_me: isMe, lang })}
      title={me && !isMe ? t(`Compare with @${r.login}`, `Comparar com @${r.login}`) : `@${r.login}`}
      className={`flex items-center gap-3 border-[3px] bg-bg p-2 pl-4 transition-colors duration-150 ${isMe ? "border-lime" : "border-border hover:border-border-light"}`}
    >
      <span className={`w-7 shrink-0 text-sm tabular-nums ${isMe ? "text-lime" : "text-muted"}`}>{rank}</span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={r.avatar} alt="" width={36} height={36} loading="lazy" className="h-9 w-9 shrink-0 bg-bg-raised" />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className={`truncate text-sm normal-case ${isMe ? "text-lime" : "text-cream"}`}>@{r.login}</p>
          <p className={`shrink-0 text-sm tabular-nums ${isMe ? "text-lime" : "text-cream"}`}>{fmt(r.contributions)}</p>
        </div>
        <div className="mt-1.5 h-1.5 bg-bg-raised">
          <div className={`h-full ${isMe ? "bg-lime" : "bg-lime/70"}`} style={{ width: `${Math.max(1, (r.contributions / max) * 100)}%` }} />
        </div>
      </div>
    </a>
  );

  return (
    <div className="space-y-2">
      {rows.map((r, i) => row(r, i + 1, r.login === me))}
      {mine && me && !inList && (
        <>
          <p className="py-1 text-center text-sm text-dim" aria-hidden>
            ···
          </p>
          {row({ login: me, avatar: `https://github.com/${me}.png?size=96`, contributions: mine.contributions }, mine.rank, true)}
          <p className="text-xs text-muted normal-case">
            {t(`You're #${fmt(mine.rank)} of ${fmt(mine.of)}.`, `Você está em #${fmt(mine.rank)} de ${fmt(mine.of)}.`)}
          </p>
        </>
      )}
    </div>
  );
}
