import { unstable_cache } from "next/cache";
import { getWrapped } from "@/lib/wrapped";
import { getWrappedCity } from "@/lib/wrapped-building";
import type { WrappedCity } from "@/lib/wrapped-shared";
import { FAMOUS, type Famous, type FamousEntry } from "@/lib/wrapped-famous-shared";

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
