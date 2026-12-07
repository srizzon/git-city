import type { Metadata } from "next";
import { WRAPPED_YEAR } from "@/lib/wrapped-shared";
import { getWrappedRanking } from "@/lib/wrapped-building";
import { getWrappedLang } from "@/lib/wrapped-lang";
import RankingList from "@/components/wrapped/RankingList";
import UnwrapForm from "@/components/wrapped/UnwrapForm";
import BackToWrapped from "@/components/wrapped/BackToWrapped";
import TrackView from "@/components/wrapped/TrackView";
import LangSwitch from "@/components/wrapped/LangSwitch";

const COPY = {
  en: {
    title: `Who coded the most in ${WRAPPED_YEAR} · Git City Wrapped`,
    kicker: `Git City Wrapped ${WRAPPED_YEAR}`,
    h1: `Who coded the most in ${WRAPPED_YEAR}`,
    sub: "Everyone who opened their Wrapped, by contributions on GitHub this year.",
    join: "Not on it yet? Open yours:",
    empty: "No one yet. Open yours and start the ranking.",
  },
  pt: {
    title: `Quem mais codou em ${WRAPPED_YEAR} · Git City Wrapped`,
    kicker: `Git City Wrapped ${WRAPPED_YEAR}`,
    h1: `Quem mais codou em ${WRAPPED_YEAR}`,
    sub: "Todo mundo que abriu o Wrapped, por contribuições no GitHub este ano.",
    join: "Ainda não tá aqui? Abra o seu:",
    empty: "Ninguém ainda. Abra o seu e comece o ranking.",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const t = COPY[await getWrappedLang()];
  return {
    title: t.title,
    description: t.sub,
    alternates: { canonical: "/wrapped/ranking" },
    openGraph: { title: t.title, description: t.sub },
    twitter: { card: "summary_large_image", title: t.title, description: t.sub, site: "@samuelrizzondev" },
  };
}

export default async function WrappedRanking() {
  const lang = await getWrappedLang();
  const t = COPY[lang];
  const rows = await getWrappedRanking(WRAPPED_YEAR, 100).catch(() => []);
  return (
    <main className="min-h-screen bg-bg font-pixel uppercase text-warm">
      <TrackView event="ranking_viewed" props={{ lang, where: "page", devs: rows.length }} />
      <div className="mx-auto max-w-2xl px-5 py-8 sm:px-6">
        <div className="flex items-center justify-between">
          <BackToWrapped className="text-sm text-muted transition-colors hover:text-cream">&larr; Git City Wrapped</BackToWrapped>
          <LangSwitch lang={lang} />
        </div>
        <p className="mt-12 text-sm text-lime">{t.kicker}</p>
        <h1 className="mt-4 text-4xl leading-[0.95] text-cream sm:text-6xl">{t.h1}</h1>
        <p className="mt-5 max-w-md text-sm leading-relaxed text-muted normal-case sm:text-base">{t.sub}</p>
        <div className="mt-8 max-w-md">
          <p className="mb-3 text-xs text-warm normal-case">{t.join}</p>
          <UnwrapForm lang={lang} where="ranking" />
        </div>
        <div className="mt-12">{rows.length ? <RankingList lang={lang} rows={rows} where="page" /> : <p className="text-sm text-muted normal-case">{t.empty}</p>}</div>
      </div>
    </main>
  );
}
