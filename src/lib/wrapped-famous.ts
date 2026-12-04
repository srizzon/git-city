import { unstable_cache } from "next/cache";
import { getWrapped } from "@/lib/wrapped";
import { getWrappedCity } from "@/lib/wrapped-building";
import { getWrappedGame, getWrappedStory } from "@/lib/wrapped-story";
import type { WrappedCity } from "@/lib/wrapped-shared";
import { FAMOUS, HERO_BR, HERO_EN, type Famous, type FamousEntry, type HeroRow } from "@/lib/wrapped-famous-shared";

// The landing's famous devs: their real 2026, one line each on who they are, in groups.

async function loadOne(f: Famous): Promise<Omit<FamousEntry, "story" | "game"> | null> {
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

/** Runs `fn` over `items` a few at a time, so GitHub doesn't rate-limit a burst. */
async function inBatches<T, R>(items: T[], size: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < items.length; i += size) out.push(...(await Promise.all(items.slice(i, i + size).map(fn))));
  return out;
}

/** Everyone who loaded, in list order, with the extras their share cards draw. Cached so the
 * landing never waits on GitHub; a fill where most of them failed throws, so it isn't kept. */
export const getFamous = unstable_cache(
  async (): Promise<FamousEntry[]> => {
    const got = await Promise.all(FAMOUS.map(loadOne));
    // GitHub drops some of a burst: ask again for the missing ones, one at a time.
    for (const [i, e] of got.entries()) if (!e) got[i] = await loadOne(FAMOUS[i]);
    const base = got.filter((e): e is Omit<FamousEntry, "story" | "game"> => !!e);
    if (base.length < FAMOUS.length / 2) throw new Error("famous devs: GitHub answered for too few");
    return inBatches(base, 4, async (e) => {
      const [story, game] = await Promise.all([getWrappedStory(e.data.login).catch(() => null), getWrappedGame(e.data.login).catch(() => null)]);
      return { ...e, story, game };
    });
  },
  ["wrapped-famous-v4"],
  { revalidate: 60 * 60 * 6 },
);

/** The hero board: the fixed cast for the language, most 2026 contributions first. */
export const getHeroBoard = unstable_cache(
  async (lang: "en" | "pt"): Promise<HeroRow[]> => {
    const cast = lang === "pt" ? HERO_BR : HERO_EN;
    const one = async (f: (typeof cast)[number]): Promise<HeroRow | null> => {
      try {
        const d = await getWrapped(f.login);
        return { login: d.login, name: f.name, bio: f.bio, avatar: d.avatarUrl, n: d.contributions };
      } catch {
        return null;
      }
    };
    const rows = await Promise.all(cast.map(one));
    // GitHub drops some of a burst: ask again for the missing ones, one at a time.
    for (const [i, r] of rows.entries()) if (!r) rows[i] = await one(cast[i]);
    // The cast is fixed: a fill missing someone throws, so it isn't kept for 6 hours.
    if (rows.some((r) => !r)) throw new Error("hero board: GitHub didn't answer for the whole cast");
    return (rows as HeroRow[]).sort((a, b) => b.n - a.n);
  },
  ["wrapped-hero-board-v6"],
  { revalidate: 60 * 60 * 6 },
);
