import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getWrapped, normalizeLogin, vsResult, VS_ROWS, MONTHS, type WrappedData } from "@/lib/wrapped";
import VsShare from "@/components/wrapped/VsShare";
import VsForm from "@/components/wrapped/VsForm";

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
  const { wins, winner, headline } = vsResult(x, y);

  const face = (d: WrappedData, i: 0 | 1) => (
    <Link href={`/wrapped/${d.login}`} className="flex flex-col items-center gap-2">
      <span className="relative">
        {winner === i && (
          <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-lime px-1.5 text-[10px] text-bg">Winner</span>
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={d.avatarUrl} alt="" width={88} height={88} className={`h-20 w-20 border-[3px] sm:h-22 sm:w-22 ${winner === i ? "border-lime" : "border-border"}`} />
      </span>
      <span className="max-w-[9rem] truncate text-sm text-cream normal-case">@{d.login}</span>
    </Link>
  );

  return (
    <main className="min-h-screen bg-bg pb-24 font-pixel uppercase text-warm">
      <nav className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4 sm:px-6">
        <Link href="/wrapped" className="text-sm text-muted transition-colors hover:text-cream">&larr; Wrapped</Link>
        <Link href="/" className="text-xs text-muted transition-colors hover:text-cream">Git City</Link>
      </nav>

      <section className="border-t-[3px] border-border">
        <div className="mx-auto max-w-3xl px-4 pt-10 text-center sm:px-6">
          <p className="text-xs tracking-widest text-muted">Head to head · {x.year}</p>
          <div className="mt-6 flex items-center justify-center gap-6 sm:gap-10">
            {face(x, 0)}
            <span className="text-xl text-dim">vs</span>
            {face(y, 1)}
          </div>
          <h1 className="mt-8 text-3xl leading-tight text-cream normal-case sm:text-5xl">{headline}</h1>
          <p className="mt-4 inline-block bg-lime px-3 py-1 text-sm text-bg">
            {Math.max(...wins)}-{Math.min(...wins)}
          </p>
        </div>
      </section>

      <section className="mx-auto mt-12 max-w-2xl space-y-7 px-4 sm:px-6">
        {VS_ROWS.map((r) => {
          const p = r.get(x);
          const q = r.get(y);
          const share = p + q === 0 ? 50 : (p / (p + q)) * 100;
          return (
            <div key={r.key} className="space-y-2">
              <div className="flex items-end justify-between gap-3">
                <span className={`text-2xl sm:text-3xl ${p >= q ? "text-cream" : "text-dim"}`}>{r.fmt(p)}</span>
                <span className="pb-1 text-[11px] text-muted">{r.label}</span>
                <span className={`text-2xl sm:text-3xl ${q >= p ? "text-cream" : "text-dim"}`}>{r.fmt(q)}</span>
              </div>
              <div className="flex h-3 gap-1">
                <div className={p > q ? "bg-lime" : "bg-border-light"} style={{ width: `${share}%` }} />
                <div className={q > p ? "bg-lime" : "bg-border-light"} style={{ width: `${100 - share}%` }} />
              </div>
            </div>
          );
        })}
        <div className="flex justify-between text-xs text-muted">
          <span>{MONTHS[x.bestMonth]}</span>
          <span>Best month</span>
          <span>{MONTHS[y.bestMonth]}</span>
        </div>
        <div className="flex justify-between text-xs text-muted">
          <span>{x.languages[0]?.name ?? "—"}</span>
          <span>Top language</span>
          <span>{y.languages[0]?.name ?? "—"}</span>
        </div>
      </section>

      <section className="mx-auto mt-14 max-w-2xl px-4 sm:px-6">
        <VsShare a={x.login} b={y.login} headline={headline} />
      </section>

      <section className="mx-auto mt-14 max-w-2xl border-t-[3px] border-border px-4 pt-10 sm:px-6">
        <p className="mb-4 text-center text-xs text-muted">Try another pair</p>
        <VsForm />
      </section>
    </main>
  );
}
