"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { WRAPPED_YEAR } from "@/lib/wrapped-shared";
import { YouRow } from "./HeroBoard";
import RankingList, { useMyRank, useWrappedMe, type RankRow } from "./RankingList";

// The landing hero: the real Wrapped ranking as a podium, with the "where do I land?" row on top.
// The headline isn't fixed: it asks "did you code more than @x?" with x cycling through the
// ranking (that dev's entry lights up), and once the visitor is in it, it says where they stand.

type Lang = "en" | "pt";
const SHOWN = 8;
const EVERY = 2800;

export default function HeroRanking({ lang, rows, total }: { lang: Lang; rows: RankRow[]; total: number }) {
  const t = (en: string, pt: string) => (lang === "pt" ? pt : en);
  const fmt = (n: number) => n.toLocaleString(lang === "pt" ? "pt-BR" : "en-US");
  const top = rows.slice(0, SHOWN);
  const me = useWrappedMe();
  const mine = useMyRank(me, top);
  const rivals = top.filter((r) => r.login !== me);
  const [ri, setRi] = useState(0);
  useEffect(() => {
    if (mine || rivals.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setRi((i) => i + 1), EVERY);
    return () => clearInterval(id);
  }, [mine, rivals.length]);
  const rival = mine ? null : rivals[ri % Math.max(1, rivals.length)];
  const above = mine?.above ?? null;

  return (
    <div className="mx-auto grid max-w-6xl grid-cols-1 gap-12 px-5 pt-12 pb-16 sm:px-6 md:grid-cols-[minmax(0,1fr)_minmax(0,520px)] md:items-start md:pt-20 md:pb-24">
      <style>{`
        @keyframes hr-in { from { opacity: 0; transform: translateY(6px) } }
        .hr-name { display: inline-block; animation: hr-in 220ms cubic-bezier(0.23,1,0.32,1) both }
        @media (prefers-reduced-motion: reduce) { .hr-name { animation: none } }
      `}</style>
      <div className="min-w-0 md:self-center" style={{ containerType: "inline-size" }}>
        <p className="text-sm text-lime">Git City Wrapped {WRAPPED_YEAR}</p>
        <h1 className="mt-5 -ml-[0.07em] text-[34px] leading-[0.95] text-cream sm:text-5xl lg:-ml-[0.085em] lg:text-6xl">
          {mine ? (
            above ? (
              // The chase, not the standing: how far the next dev up is, with their name on its own line.
              <>
                {t(`You're ${fmt(above.contributions - mine.contributions + 1)} contributions behind`, `Faltam ${fmt(above.contributions - mine.contributions + 1)} contribuições pra passar`)}
                <span className="block whitespace-nowrap" style={{ fontSize: `min(1em, calc(100cqw / ${(above.login.length + 1) * 0.7}))` }}>
                  <span className="text-lime normal-case">@{above.login}</span>
                </span>
              </>
            ) : (
              t("You coded more than everyone here", "Você codou mais que todo mundo aqui")
            )
          ) : rival ? (
            <>
              {t("Did you code more than ", "Você codou mais que ")}
              {/* The name always takes its own line and shrinks to fit it, so the headline keeps its height
                  (the column doesn't jump) and a long login never breaks mid-word. */}
              <span className="block whitespace-nowrap" style={{ fontSize: `min(1em, calc(100cqw / ${(rival.login.length + 2) * 0.7}))` }}>
                <span key={rival.login} className="hr-name text-lime normal-case">@{rival.login}</span>?
              </span>
            </>
          ) : (
            t(`Your ${WRAPPED_YEAR} in code`, `Seu ${WRAPPED_YEAR} em código`)
          )}
        </h1>
        <p className="mt-6 max-w-sm text-base leading-relaxed text-warm normal-case sm:text-lg">
          {mine
            ? t(`You're #${fmt(mine.rank)} of ${fmt(mine.of)} devs in the ${WRAPPED_YEAR} ranking.`, `Você está em #${fmt(mine.rank)} de ${fmt(mine.of)} devs no ranking de ${WRAPPED_YEAR}.`)
            : t(`${fmt(total)} devs ranked by contributions. Type yours to find your place.`, `${fmt(total)} devs por contribuições. Digite o seu pra achar seu lugar.`)}
        </p>
      </div>
      <div className="min-w-0 space-y-2">
        <YouRow lang={lang} />
        <RankingList lang={lang} rows={top} where="landing" me={me} mine={mine} lit={rival?.login ?? null} />
        <Link href="/wrapped/ranking" className="inline-block pt-3 text-sm text-lime transition-colors hover:text-cream">
          {t("Full ranking", "Ranking completo")} &rarr;
        </Link>
      </div>
    </div>
  );
}
