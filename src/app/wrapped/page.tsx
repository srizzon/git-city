import type { Metadata } from "next";
import Link from "next/link";
import { WRAPPED_YEAR } from "@/lib/wrapped-shared";
import VsForm from "@/components/wrapped/VsForm";
import HeroBoard from "@/components/wrapped/HeroBoard";
import DotGlow from "@/components/wrapped/DotGlow";
import FamousDevs from "@/components/wrapped/FamousDevs";
import LangSwitch from "@/components/wrapped/LangSwitch";
import { getFamous, getHeroBoard } from "@/lib/wrapped-famous";
import { getWrappedProof } from "@/lib/wrapped-building";
import LiveWall from "@/components/wrapped/LiveWall";
import { getWrappedLang } from "@/lib/wrapped-lang";

const COPY = {
  en: {
    title: `Git City Wrapped ${WRAPPED_YEAR} · Your year in code`,
    description: "Type a GitHub username and watch your year in code as a story, then share it as a card.",
    back: "City",
    bookTitle: `Famous devs' ${WRAPPED_YEAR}`,
    bookSub: "Real numbers, straight from GitHub. Tap one to see all their cards.",
    vsTitle: "Head to head",
    vsSub: "Put your year next to a friend's.",
  },
  pt: {
    title: `Git City Wrapped ${WRAPPED_YEAR} · Seu ano em código`,
    description: "Digite um usuário do GitHub e veja seu ano em código como um story. Depois compartilhe como card.",
    back: "Cidade",
    bookTitle: `O ${WRAPPED_YEAR} dos famosos`,
    bookSub: "Números reais, direto do GitHub. Toque em um pra ver todos os cards.",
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
    openGraph: { title: t.title, description: t.description, images: [{ url: "/api/wrapped/antfu/card?style=og", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title: t.title, description: t.description, site: "@samuelrizzondev" },
  };
}

export default async function WrappedHome() {
  const lang = await getWrappedLang();
  const [board, book, proof] = await Promise.all([getHeroBoard(lang).catch(() => []), getFamous().catch(() => []), getWrappedProof(WRAPPED_YEAR).catch(() => null)]);
  const t = COPY[lang];

  return (
    <main className="min-h-screen bg-bg pb-24 font-pixel uppercase text-warm">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-6">
        <Link href="/" className="text-sm text-muted transition-colors hover:text-cream">&larr; {t.back}</Link>
        <LangSwitch lang={lang} />
      </nav>

      <DotGlow className="border-t-[3px] border-border">
        <HeroBoard lang={lang} rows={board} />
      </DotGlow>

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

      <section className="mx-auto mt-16 max-w-6xl border-t-[3px] border-border px-5 pt-14 sm:px-6">
        <div className="max-w-xl">
          <h2 className="text-3xl leading-tight text-cream sm:text-5xl">{t.vsTitle}</h2>
          <p className="mt-4 mb-6 text-sm leading-relaxed text-muted normal-case sm:text-base">{t.vsSub}</p>
          <VsForm lang={lang} />
        </div>
      </section>
    </main>
  );
}
