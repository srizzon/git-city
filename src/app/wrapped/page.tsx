import type { Metadata } from "next";
import Link from "next/link";
import { WRAPPED_YEAR } from "@/lib/wrapped-shared";
import UnwrapForm from "@/components/wrapped/UnwrapForm";
import VsForm from "@/components/wrapped/VsForm";
import { getWrappedProof } from "@/lib/wrapped-building";

export const revalidate = 300;

const title = `Git City Wrapped ${WRAPPED_YEAR} · Your year in code`;
const description = "Type a GitHub username and watch your year in code: contributions, streak, best month, stars, languages. Then share your card.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/wrapped" },
  openGraph: { title, description, images: [{ url: "/api/wrapped/torvalds/card?style=og", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title, description, site: "@samuelrizzondev" },
};

const EXAMPLES = [
  { login: "torvalds", style: "bento", accent: "lime" },
  { login: "yyx990803", style: "headline", accent: "sky" },
  { login: "sindresorhus", style: "poster", accent: "pink" },
] as const;

export default async function WrappedHome() {
  const proof = await getWrappedProof(WRAPPED_YEAR).catch(() => null);
  return (
    <main className="min-h-screen bg-bg pb-24 font-pixel uppercase text-warm">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <Link href="/" className="text-sm text-muted transition-colors hover:text-cream">&larr; City</Link>
        <span className="text-xs text-muted">{WRAPPED_YEAR}</span>
      </nav>

      <section className="border-t-[3px] border-border">
        <div className="mx-auto max-w-3xl px-4 pt-14 pb-12 text-center sm:px-6 sm:pt-20">
          <p className="text-xs tracking-widest text-muted sm:text-sm">Git City Wrapped</p>
          <h1 className="mt-5 text-5xl leading-none text-cream sm:text-7xl">
            Your {WRAPPED_YEAR}
            <br />
            <span className="text-lime">in code</span>
          </h1>
          <p className="mx-auto mt-6 max-w-md text-base leading-relaxed text-balance text-cream normal-case sm:text-lg">
            Type a GitHub username. Watch your year as a story, then share your card.
          </p>
          <div className="mx-auto mt-8 max-w-md">
            <UnwrapForm />
          </div>
          <Link href="/wrapped/torvalds" className="mt-5 inline-block text-xs text-muted underline-offset-4 hover:text-cream hover:underline">
            Watch @torvalds&apos; year &rarr;
          </Link>
        </div>
      </section>

      {proof && (
        <section className="border-t-[3px] border-border">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
            <p className="text-4xl leading-none text-cream sm:text-6xl">{proof.total.toLocaleString("en-US")}</p>
            <p className="mt-2 text-sm text-muted">devs wrapped their {WRAPPED_YEAR}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {proof.latest.map((d) => (
                <Link key={d.login} href={`/wrapped/${d.login}`} title={`@${d.login}`} className="border-[3px] border-border transition-colors hover:border-cream">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={d.avatar_url ?? `https://github.com/${d.login}.png?size=80`} alt={`@${d.login}`} width={40} height={40} className="h-10 w-10" />
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="border-t-[3px] border-border">
        <div className="mx-auto max-w-6xl px-4 pt-12 sm:px-6">
          <p className="text-xs tracking-widest text-muted">Three styles, five colours</p>
          <div className="mt-6 grid gap-6 sm:grid-cols-3">
            {EXAMPLES.map((e) => (
              <Link key={e.login} href={`/wrapped/${e.login}`} className="group block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/wrapped/${e.login}/card?style=${e.style}&accent=${e.accent}`}
                  alt={`@${e.login}'s ${WRAPPED_YEAR} card`}
                  width={1080}
                  height={1440}
                  loading="lazy"
                  className="w-full border-[3px] border-border transition-colors group-hover:border-cream"
                />
                <p className="mt-3 text-sm text-cream normal-case">@{e.login}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-3xl border-t-[3px] border-border px-4 pt-12 sm:px-6">
        <p className="text-xs tracking-widest text-muted">Head to head</p>
        <p className="mt-3 mb-5 text-lg text-cream normal-case">Put your year next to a friend&apos;s.</p>
        <VsForm />
      </section>
    </main>
  );
}
