import type { Metadata } from "next";
import Link from "next/link";
import { WRAPPED_YEAR } from "@/lib/wrapped-shared";
import { getWrapped } from "@/lib/wrapped";
import UnwrapForm from "@/components/wrapped/UnwrapForm";
import VsForm from "@/components/wrapped/VsForm";
import LiveStory, { type Example } from "@/components/wrapped/LiveStory";
import CardWall, { type WallPick } from "@/components/wrapped/CardWall";
import { getWrappedCity, getWrappedProof } from "@/lib/wrapped-building";

export const revalidate = 300;

const title = `Git City Wrapped ${WRAPPED_YEAR} · Your year in code`;
const description = "Type a GitHub username and watch your year in code as a story, then share it as a card.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/wrapped" },
  openGraph: { title, description, images: [{ url: "/api/wrapped/antfu/card?style=og", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title, description, site: "@samuelrizzondev" },
};

// Real devs. The phone plays the first ones; the wall shows one card each.
const PHONE = ["antfu", "mitchellh", "filipedeschamps", "ThePrimeagen"];
const WALL: WallPick[] = [
  { login: "antfu", cards: ["tiles"], accent: 0 },
  { login: "mitchellh", cards: ["calendar"], accent: 2 },
  { login: "shadcn", cards: ["receipt"], accent: 1 },
  { login: "ThePrimeagen", cards: ["duel", "summary"], accent: 3 },
  { login: "srizzon", cards: ["address", "resident", "summary"], accent: 0 },
  { login: "filipedeschamps", cards: ["summary"], accent: 4 },
  { login: "kentcdodds", cards: ["duel", "calendar"], accent: 2 },
  { login: "akitaonrails", cards: ["tiles"], accent: 4 },
  { login: "levelsio", cards: ["receipt"], accent: 3 },
];

async function load(login: string): Promise<Example | null> {
  try {
    const [data, city] = await Promise.all([getWrapped(login), getWrappedCity(login).catch(() => ({ resident: null, lot: null }))]);
    return data.contributions > 0 ? { data, city } : null;
  } catch {
    return null;
  }
}

export default async function WrappedHome() {
  const logins = [...new Set([...PHONE, ...WALL.map((w) => w.login)])];
  const [proof, ...loaded] = await Promise.all([getWrappedProof(WRAPPED_YEAR).catch(() => null), ...logins.map(load)]);
  const examples = loaded.filter((e): e is Example => !!e);
  const phone = PHONE.map((l) => examples.find((e) => e.data.login.toLowerCase() === l.toLowerCase())).filter((e): e is Example => !!e);

  return (
    <main className="min-h-screen bg-bg pb-24 font-pixel uppercase text-warm">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-6">
        <Link href="/" className="text-sm text-muted transition-colors hover:text-cream">&larr; City</Link>
        <span className="text-xs text-muted">Wrapped {WRAPPED_YEAR}</span>
      </nav>

      <section className="border-t-[3px] border-border">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-12 pb-16 sm:px-6 md:grid-cols-[1fr_auto] md:gap-10 lg:gap-20 md:pt-20 md:pb-24">
          <div className="min-w-0">
            <h1 className="text-[44px] leading-[0.95] text-cream sm:text-7xl lg:text-8xl">
              Your <span className="text-lime">{WRAPPED_YEAR}</span>
              <br />
              in code
            </h1>
            <p className="mt-7 max-w-md text-base leading-relaxed text-cream normal-case sm:text-lg">
              Type a GitHub username. Watch the year play as a story, then share it as a card.
            </p>
            <div className="mt-8 max-w-md">
              <UnwrapForm />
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
                  <span className="text-cream">{proof.total.toLocaleString("en-US")}</span> devs unwrapped
                </p>
              </div>
            )}
          </div>
          {phone.length > 0 && (
            <div className="w-full min-w-0 justify-self-center md:w-auto">
              <LiveStory examples={phone} width={330} />
            </div>
          )}
        </div>
      </section>

      {examples.length > 0 && (
        <section className="border-t-[3px] border-border">
          <div className="mx-auto max-w-6xl px-5 pt-14 sm:px-6">
            <h2 className="text-3xl leading-tight text-cream sm:text-5xl">Real years, real cards</h2>
            <p className="mt-4 mb-10 max-w-lg text-sm leading-relaxed text-muted normal-case sm:text-base">
              Seven cards, five colours, sized for Stories or the feed. Tap one to watch that dev&apos;s year.
            </p>
            <CardWall examples={examples} picks={WALL} />
          </div>
        </section>
      )}

      <section className="mx-auto mt-16 max-w-6xl border-t-[3px] border-border px-5 pt-14 sm:px-6">
        <div className="max-w-xl">
          <h2 className="text-3xl leading-tight text-cream sm:text-5xl">Head to head</h2>
          <p className="mt-4 mb-6 text-sm leading-relaxed text-muted normal-case sm:text-base">Put your year next to a friend&apos;s.</p>
          <VsForm />
        </div>
      </section>
    </main>
  );
}
