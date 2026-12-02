import type { Metadata } from "next";
import Link from "next/link";
import { WRAPPED_YEAR } from "@/lib/wrapped-shared";
import UnwrapForm from "@/components/wrapped/UnwrapForm";
import VsForm from "@/components/wrapped/VsForm";
import LiveStory, { type Example } from "@/components/wrapped/LiveStory";
import FamousDevs from "@/components/wrapped/FamousDevs";
import LangSwitch from "@/components/wrapped/LangSwitch";
import { getWrappedProof } from "@/lib/wrapped-building";
import { getFamous } from "@/lib/wrapped-famous";
import { getWrappedLang } from "@/lib/wrapped-lang";

const COPY = {
  en: {
    title: `Git City Wrapped ${WRAPPED_YEAR} · Your year in code`,
    description: "Type a GitHub username and watch your year in code as a story, then share it as a card.",
    back: "City",
    h1a: "Your",
    h1b: "in code",
    sub: "Type a GitHub username. Watch the year play as a story, then share it as a card.",
    unwrapped: "devs unwrapped",
    bookTitle: `Famous devs' ${WRAPPED_YEAR}`,
    bookSub: "Real numbers, straight from GitHub. Tap one to see all their cards.",
    vsTitle: "Head to head",
    vsSub: "Put your year next to a friend's.",
  },
  pt: {
    title: `Git City Wrapped ${WRAPPED_YEAR} · Seu ano em código`,
    description: "Digite um usuário do GitHub e veja seu ano em código como um story. Depois compartilhe como card.",
    back: "Cidade",
    h1a: "Seu",
    h1b: "em código",
    sub: "Digite um usuário do GitHub. Veja o ano passar como um story e compartilhe como card.",
    unwrapped: "devs já abriram",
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

// The phone in the hero plays these, in order.
const PHONE = ["dhh", "shadcn", "mitchellh", "antfu"];

export default async function WrappedHome() {
  const [lang, proof, book] = await Promise.all([getWrappedLang(), getWrappedProof(WRAPPED_YEAR).catch(() => null), getFamous().catch(() => [])]);
  const t = COPY[lang];
  const phone: Example[] = PHONE.map((l) => book.find((e) => e.famous.login === l))
    .filter((e) => !!e)
    .map((e) => ({ data: e.data, city: e.city, name: e.famous.name, bio: e.famous.bio[lang] }));

  return (
    <main className="min-h-screen bg-bg pb-24 font-pixel uppercase text-warm">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-6">
        <Link href="/" className="text-sm text-muted transition-colors hover:text-cream">&larr; {t.back}</Link>
        <LangSwitch lang={lang} />
      </nav>

      <section className="border-t-[3px] border-border">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-12 pb-16 sm:px-6 md:grid-cols-[1fr_auto] md:gap-10 md:pt-20 md:pb-24 lg:gap-20">
          <div className="min-w-0">
            <h1 className="text-[44px] leading-[0.95] text-cream sm:text-7xl lg:text-8xl">
              {t.h1a} <span className="text-lime">{WRAPPED_YEAR}</span>
              <br />
              {t.h1b}
            </h1>
            <p className="mt-7 max-w-md text-base leading-relaxed text-cream normal-case sm:text-lg">{t.sub}</p>
            <div className="mt-8 max-w-md">
              <UnwrapForm lang={lang} />
            </div>
            {proof && proof.total >= 100 && (
              <div className="mt-8 flex items-center gap-4">
                <div className="flex">
                  {proof.latest.slice(0, 6).map((d, n) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={d.login}
                      src={d.avatar_url ?? `https://github.com/${d.login}.png?size=64`}
                      alt=""
                      width={32}
                      height={32}
                      className="h-8 w-8 border-[3px] border-bg"
                      style={{ marginLeft: n ? -8 : 0 }}
                    />
                  ))}
                </div>
                <p className="text-xs text-muted">
                  <span className="text-cream">{proof.total.toLocaleString(lang === "pt" ? "pt-BR" : "en-US")}</span> {t.unwrapped}
                </p>
              </div>
            )}
          </div>
          {phone.length > 0 && (
            <div className="w-full min-w-0 justify-self-center md:w-auto">
              <LiveStory examples={phone} lang={lang} width={330} />
            </div>
          )}
        </div>
      </section>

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
