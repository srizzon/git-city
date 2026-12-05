import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getWrapped, normalizeLogin, WrappedError, compact } from "@/lib/wrapped";
import WrappedPlayer from "@/components/wrapped/WrappedPlayer";
import { getCityDevCount, getWrappedCity, getWrappedProof } from "@/lib/wrapped-building";
import { getWrappedLang } from "@/lib/wrapped-lang";

type Props = { params: Promise<{ username: string }> };

async function load(username: string) {
  try {
    return await getWrapped(username);
  } catch (err) {
    if (err instanceof WrappedError && err.code === "not_found") return null;
    throw err;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const login = normalizeLogin((await params).username);
  const data = login ? await load(login).catch(() => null) : null;
  if (!data) return { title: "Git City Wrapped" };
  const title = `@${data.login}'s ${data.year} in code · Git City Wrapped`;
  const description = `${compact(data.contributions)} contributions, ${data.longestStreak}-day streak, ${compact(data.stars)} stars. Unwrap yours.`;
  const image = `/api/wrapped/${data.login}/card?style=og`;
  return {
    title,
    description,
    alternates: { canonical: `/wrapped/${data.login}` },
    openGraph: { title, description, images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [image], site: "@samuelrizzondev" },
  };
}

export default async function WrappedPage({ params }: Props) {
  const login = normalizeLogin((await params).username);
  if (!login) notFound();
  const data = await load(login);
  if (!data) notFound();
  const [city, lang, got, devs] = await Promise.all([
    getWrappedCity(data.login).catch(() => ({ resident: null, lot: null })),
    getWrappedLang(),
    getWrappedProof(data.year).catch(() => null),
    getCityDevCount().catch(() => 0),
  ]);
  // The opening counts the devs who unwrapped and shows the latest faces, never the dev's own.
  const proof = {
    total: got?.total ?? 0,
    faces: (got?.latest ?? []).filter((f) => f.login !== data.login.toLowerCase() && f.avatar_url).map((f) => f.avatar_url!),
  };
  return <WrappedPlayer data={data} city={city} lang={lang} proof={proof} devs={devs} />;
}
