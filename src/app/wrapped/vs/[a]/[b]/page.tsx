import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getWrapped, normalizeLogin, vsResult, VS_ROWS, type WrappedData } from "@/lib/wrapped";
import VsShareStage from "@/components/wrapped/VsShareStage";
import VsForm from "@/components/wrapped/VsForm";
import BackToWrapped from "@/components/wrapped/BackToWrapped";
import LangSwitch from "@/components/wrapped/LangSwitch";
import { getWrappedLang } from "@/lib/wrapped-lang";

const COPY = {
  en: { kicker: "Head to head", winner: "Winner", takes: (l: string) => `@${l} takes it`, even: "Dead even", bestMonth: "Best month", topLang: "Top language", share: "Share the result", again: "Another pair", home: "Git City Wrapped", city: "Explore the city", rows: { contributions: "Contributions", streak: "Longest streak", active: "Active days", stars: "Stars" } },
  pt: { kicker: "Frente a frente", winner: "Venceu", takes: (l: string) => `@${l} leva essa`, even: "Empate", bestMonth: "Melhor mês", topLang: "Linguagem top", share: "Compartilhe o resultado", again: "Outra dupla", home: "Git City Wrapped", city: "Explorar a cidade", rows: { contributions: "Contribuições", streak: "Maior streak", active: "Dias ativos", stars: "Estrelas" } },
};

type Props = { params: Promise<{ a: string; b: string }> };

async function loadPair(rawA: string, rawB: string): Promise<[WrappedData, WrappedData] | null> {
  const a = normalizeLogin(rawA);
  const b = normalizeLogin(rawB);
  if (!a || !b) return null;
  try {
    return await Promise.all([getWrapped(a), getWrapped(b)]);
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { a, b } = await params;
  const pair = await loadPair(a, b);
  if (!pair) return { title: "Git City Wrapped · Head to head" };
  const { headline } = vsResult(pair[0], pair[1]);
  const title = `@${pair[0].login} vs @${pair[1].login} · ${headline}`;
  const description = `Their ${pair[0].year} on GitHub, head to head. Put yours next to a friend's.`;
  const image = `/api/wrapped/vs/${pair[0].login}/${pair[1].login}/card`;
  return {
    title,
    description,
    openGraph: { title, description, images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [image], site: "@samuelrizzondev" },
  };
}

export default async function VsPage({ params }: Props) {
  const { a, b } = await params;
  const pair = await loadPair(a, b);
  if (!pair) notFound();
  const [x, y] = pair;
  const lang = await getWrappedLang();
  const t = COPY[lang];
  const { wins, winner } = vsResult(x, y);
  const headline = winner === null ? t.even : t.takes(winner === 0 ? x.login : y.login);
  const loc = lang === "pt" ? "pt-BR" : "en-US";
  const show = (key: string, n: number) => (key === "streak" ? `${n}d` : key === "stars" && n >= 10000 ? new Intl.NumberFormat(loc, { notation: "compact", maximumFractionDigits: 1 }).format(n) : n.toLocaleString(loc));
  const month = (m: number) => new Intl.DateTimeFormat(lang === "pt" ? "pt-BR" : "en-US", { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2000, m, 1)));

  const face = (d: WrappedData, i: 0 | 1) => (
    <Link href={`/wrapped/${d.login}`} className="flex flex-col items-center gap-2">
      <span className="relative">
        {winner === i && (
          <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-lime px-1.5 text-[10px] text-bg">{t.winner}</span>
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={d.avatarUrl} alt="" width={88} height={88} className={`h-20 w-20 border-[3px] sm:h-22 sm:w-22 ${winner === i ? "border-lime" : "border-border"}`} />
      </span>
      <span className="max-w-[9rem] truncate text-sm text-cream normal-case">@{d.login}</span>
    </Link>
  );

  return (
    <main className="min-h-screen bg-bg font-pixel uppercase text-warm">
      <header className="mx-auto max-w-6xl px-5 pt-8 sm:px-6">
        <BackToWrapped className="text-sm text-muted transition-colors hover:text-cream">&larr; {t.home}</BackToWrapped>
      </header>

      <div className="mx-auto grid max-w-6xl gap-14 px-5 pt-10 sm:px-6 md:grid-cols-[minmax(0,1fr)_360px] md:gap-16 md:pt-14">
        <div className="min-w-0 md:col-start-1 md:row-start-1">
          <section className="text-center">
            <p className="text-xs tracking-widest text-muted">{t.kicker} · {x.year}</p>
            <div className="mt-6 flex items-center justify-center gap-6 sm:gap-10">
              {face(x, 0)}
              <span className="text-xl text-dim">vs</span>
              {face(y, 1)}
            </div>
            <h1 className="mt-8 text-3xl leading-tight text-cream normal-case sm:text-5xl">{headline}</h1>
            <p className="mt-4 inline-block bg-lime px-3 py-1 text-sm text-bg">
              {wins[0]}-{wins[1]}
            </p>
          </section>

          <section className="mx-auto mt-12 max-w-2xl space-y-7">
            {VS_ROWS.map((r) => {
              const p = r.get(x);
              const q = r.get(y);
              const share = p + q === 0 ? 50 : (p / (p + q)) * 100;
              return (
                <div key={r.key} className="space-y-2">
                  <div className="flex items-end justify-between gap-3">
                    <span className={`text-2xl sm:text-3xl ${p >= q ? "text-cream" : "text-dim"}`}>{show(r.key, p)}</span>
                    <span className="pb-1 text-[11px] text-muted">{t.rows[r.key]}</span>
                    <span className={`text-2xl sm:text-3xl ${q >= p ? "text-cream" : "text-dim"}`}>{show(r.key, q)}</span>
                  </div>
                  <div className="flex h-3 gap-1">
                    <div className={p > q ? "bg-lime" : "bg-border-light"} style={{ width: `${share}%` }} />
                    <div className={q > p ? "bg-lime" : "bg-border-light"} style={{ width: `${100 - share}%` }} />
                  </div>
                </div>
              );
            })}
            <div className="flex justify-between text-xs text-muted">
              <span>{month(x.bestMonth)}</span>
              <span>{t.bestMonth}</span>
              <span>{month(y.bestMonth)}</span>
            </div>
            <div className="flex justify-between text-xs text-muted">
              <span>{x.languages[0]?.name ?? "—"}</span>
              <span>{t.topLang}</span>
              <span>{y.languages[0]?.name ?? "—"}</span>
            </div>
          </section>

        </div>

        <section className="md:col-start-2 md:row-span-2 md:row-start-1 md:sticky md:top-6 md:self-start">
          <p className="mb-4 text-center text-xs text-muted">{t.share}</p>
          <VsShareStage x={x} y={y} lang={lang} />
        </section>

        {/* Under the bars on a wide screen, after the share on a phone. */}
        <section className="mx-auto w-full max-w-2xl border-t-[3px] border-border pt-10 md:col-start-1 md:row-start-2">
          <p className="mb-4 text-center text-xs text-muted">{t.again}</p>
          <VsForm lang={lang} />
        </section>
      </div>

      <footer className="mt-24 border-t-[3px] border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6 sm:px-6">
          <Link href="/" className="text-sm text-muted transition-colors hover:text-cream">{t.city} &rarr;</Link>
          <LangSwitch lang={lang} />
        </div>
      </footer>
    </main>
  );
}
