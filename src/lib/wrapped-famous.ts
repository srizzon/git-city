import { unstable_cache } from "next/cache";
import { getWrapped } from "@/lib/wrapped";
import { getWrappedCity } from "@/lib/wrapped-building";
import type { WrappedCity } from "@/lib/wrapped-shared";
import { FAMOUS, HERO_BR, type Famous, type FamousEntry, type HeroRow } from "@/lib/wrapped-famous-shared";

// The landing's famous devs: their real 2026, one line each on who they are, in groups.

async function loadOne(f: Famous): Promise<FamousEntry | null> {
  try {
    const [data, city] = await Promise.all([
      getWrapped(f.login),
      getWrappedCity(f.login).catch((): WrappedCity => ({ resident: null, lot: null })),
    ]);
    return data.contributions > 0 ? { famous: f, data, city } : null;
  } catch {
    return null;
  }
}

/** Everyone who loaded, in list order. Cached so the landing never waits on GitHub. */
export const getFamous = unstable_cache(
  async (): Promise<FamousEntry[]> => (await Promise.all(FAMOUS.map(loadOne))).filter((e): e is FamousEntry => !!e),
  ["wrapped-famous-v1"],
  { revalidate: 60 * 60 * 6 },
);

/** The hero board: English readers get the famous list, Portuguese readers Brazilian devs. Most contributions first. */
export const getHeroBoard = unstable_cache(
  async (lang: "en" | "pt"): Promise<HeroRow[]> => {
    const rows: (HeroRow | null)[] =
      lang === "pt"
        ? await Promise.all(
            HERO_BR.map(async (f) => {
              try {
                const d = await getWrapped(f.login);
                return d.contributions > 0 ? { login: d.login, name: f.name, bio: f.bio, avatar: d.avatarUrl, n: d.contributions } : null;
              } catch {
                return null;
              }
            }),
          )
        : (await getFamous()).map((e) => ({ login: e.data.login, name: e.famous.name, bio: e.famous.bio.en, avatar: e.data.avatarUrl, n: e.data.contributions }));
    return rows.filter((r): r is HeroRow => !!r).sort((a, b) => b.n - a.n);
  },
  ["wrapped-hero-board-v1"],
  { revalidate: 60 * 60 * 6 },
);
