import type { Metadata } from "next";
import Link from "next/link";
import { WRAPPED_YEAR } from "@/lib/wrapped-shared";
import VsDuel from "@/components/wrapped/VsDuel";
import HeroBoard from "@/components/wrapped/HeroBoard";
import TrackView from "@/components/wrapped/TrackView";
import FamousDevs from "@/components/wrapped/FamousDevs";
import LangSwitch from "@/components/wrapped/LangSwitch";
import { getFamous, getHeroBoard } from "@/lib/wrapped-famous";
import { getWrappedProof, getWrappedRanking } from "@/lib/wrapped-building";
import HeroRanking from "@/components/wrapped/HeroRanking";
import LiveWall from "@/components/wrapped/LiveWall";
import { getWrappedLang } from "@/lib/wrapped-lang";

const COPY = {
  en: {
    title: `Git City Wrapped ${WRAPPED_YEAR} · Your year in code`,
    description: "Type a GitHub username and watch your year in code as a story, then share it as a card.",
    back: "Explore the city",
    bookTitle: `Famous devs' ${WRAPPED_YEAR}`,
    bookSub: "Real numbers, straight from GitHub. Tap one to put your year next to theirs.",
    vsTitle: "Head to head",
    vsSub: "Put your year next to a friend's.",
  },
  pt: {
    title: `Git City Wrapped ${WRAPPED_YEAR} · Seu ano em código`,
    description: "Digite um usuário do GitHub e veja seu ano em código como um story. Depois compartilhe como card.",
    back: "Explorar a cidade",
    bookTitle: `O ${WRAPPED_YEAR} dos famosos`,
    bookSub: "Números reais, direto do GitHub. Toque em um pra comparar com o seu ano.",
    vsTitle: "Frente a frente",
    vsSub: "Coloque seu ano do lado do de um amigo.",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const t = COPY[await getWrappedLang()];
  return {
    title: t.title,
    description: t.description,
    alternates: { canonical: "/wrapped" },
    openGraph: { title: t.title, description: t.description },
    twitter: { card: "summary_large_image", title: t.title, description: t.description, site: "@samuelrizzondev" },
  };
}

export default async function WrappedHome() {
  const lang = await getWrappedLang();
  const [board, book, proof, ranking] = await Promise.all([getHeroBoard(lang).catch(() => []), getFamous().catch(() => []), getWrappedProof(WRAPPED_YEAR).catch(() => null), getWrappedRanking(WRAPPED_YEAR, 8).catch(() => [])]);
  const t = COPY[lang];

  return (
    <main className="min-h-screen bg-bg font-pixel uppercase text-warm">
      <TrackView event="landing_viewed" props={{ lang, devs_unwrapped: proof?.total ?? 0 }} />
      {ranking.length >= 3 ? <HeroRanking lang={lang} rows={ranking} total={proof?.total ?? ranking.length} /> : <HeroBoard lang={lang} rows={board} />}

      <LiveWall
        lang={lang}
        total={proof?.total ?? 0}
        latest={(proof?.latest ?? []).map((d) => ({ login: d.login, avatar: d.avatar_url ?? `https://github.com/${d.login}.png?size=96` }))}
      />

      {book.length > 0 && (
        <section className="border-t-[3px] border-border">
          <div className="mx-auto max-w-6xl px-5 pt-14 sm:px-6">
            <h2 className="text-3xl leading-tight text-cream sm:text-5xl">{t.bookTitle}</h2>
            <p className="mt-4 mb-8 max-w-lg text-sm leading-relaxed text-muted normal-case sm:text-base">{t.bookSub}</p>
            <FamousDevs entries={book} lang={lang} />
          </div>
        </section>
      )}

      <section className="mt-16 border-t-[3px] border-border">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:px-6 md:py-20">
          <VsDuel lang={lang} title={t.vsTitle} sub={t.vsSub} />
        </div>
      </section>

      <footer className="border-t-[3px] border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6 sm:px-6">
          <Link href="/" className="text-sm text-muted transition-colors hover:text-cream">{t.back} &rarr;</Link>
          <LangSwitch lang={lang} />
        </div>
      </footer>
    </main>
  );
}
