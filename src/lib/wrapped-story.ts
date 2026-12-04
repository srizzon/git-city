import "server-only";
import { unstable_cache } from "next/cache";
import { getSupabaseAdmin } from "@/lib/supabase";
import { fetchWrappedStory } from "@/lib/wrapped-story-github";
import { levelFromXp } from "@/lib/xp";
import { WRAPPED_YEAR, normalizeLogin, type WrappedGame, type WrappedStory } from "@/lib/wrapped-shared";

// The story extras (GitHub) and the dev's year inside Git City. Both are optional: the Wrapped
// plays without them, just with fewer stories.

// Failures throw inside the cache so they aren't kept; the caller turns them into null.
const cachedStory = unstable_cache(
  async (login: string): Promise<WrappedStory | null> => {
    const token = process.env.GITHUB_TOKEN;
    if (!token) return null;
    return fetchWrappedStory(login, WRAPPED_YEAR, token);
  },
  ["wrapped-story-v15"],
  { revalidate: 60 * 60 * 6 },
);

export async function getWrappedStory(rawLogin: string): Promise<WrappedStory | null> {
  const login = normalizeLogin(rawLogin);
  if (!login) return null;
  try {
    return await cachedStory(login);
  } catch (err) {
    console.error("wrapped story failed", login, err instanceof Error ? err.message : err);
    return null;
  }
}

const since = `${WRAPPED_YEAR}-01-01T00:00:00Z`;

/** What the dev did in Git City this year; null when they never logged in. */
export async function getWrappedGame(rawLogin: string): Promise<WrappedGame | null> {
  const login = normalizeLogin(rawLogin);
  if (!login) return null;
  const sb = getSupabaseAdmin();
  const { data: dev } = await sb.from("developers").select("id, claimed_at, xp_total, xp_level").eq("github_login", login).maybeSingle();
  if (!dev?.claimed_at) return null;
  const id = dev.id as number;
  const count = (q: PromiseLike<{ count: number | null }>) => Promise.resolve(q).then((r) => r.count ?? 0, () => 0);
  try {
    const [visits, guests, raids, raidWins, raided, floorRows, demolished, fell, xpRows] = await Promise.all([
      sb.from("building_visits").select("building_id").eq("visitor_id", id).gte("created_at", since).limit(5000),
      sb.from("building_visits").select("visitor_id").eq("building_id", id).neq("visitor_id", id).gte("visit_date", since.slice(0, 10)).limit(20000),
      count(sb.from("raids").select("id", { count: "exact", head: true }).eq("attacker_id", id).gte("created_at", since)),
      count(sb.from("raids").select("id", { count: "exact", head: true }).eq("attacker_id", id).eq("success", true).gte("created_at", since)),
      count(sb.from("raids").select("id", { count: "exact", head: true }).eq("defender_id", id).gte("created_at", since)),
      sb.from("town_play_days").select("floors").eq("developer_id", id).gte("day", since.slice(0, 10)),
      count(sb.from("town_demolitions").select("id", { count: "exact", head: true }).eq("attacker_id", id).gte("fell_at", since)),
      sb.from("town_demolitions").select("attacker_id, fell_at").eq("victim_id", id).gte("fell_at", since).order("fell_at", { ascending: false }).limit(1).maybeSingle(),
      sb.from("xp_log").select("amount").eq("developer_id", id).gte("created_at", since).limit(20000),
    ]);
    const xpYear = ((xpRows.data ?? []) as { amount: number }[]).reduce((s, r) => s + (r.amount ?? 0), 0);
    const xpTotal = (dev.xp_total as number) ?? 0;
    const level = (dev.xp_level as number) || levelFromXp(xpTotal);
    let fellTo: WrappedGame["fellTo"] = null;
    if (fell.data?.attacker_id) {
      const { data: a } = await sb.from("developers").select("github_login, avatar_url").eq("id", fell.data.attacker_id).maybeSingle();
      if (a) fellTo = { login: a.github_login, avatarUrl: a.avatar_url ?? `https://github.com/${a.github_login}.png`, at: fell.data.fell_at };
    }
    // Visitors: one row per visitor per day, so the rows per visitor = the days they came.
    const days = new Map<number, number>();
    for (const r of (guests.data ?? []) as { visitor_id: number }[]) days.set(r.visitor_id, (days.get(r.visitor_id) ?? 0) + 1);
    const top = [...days].sort((x, y) => y[1] - x[1]).slice(0, 40);
    let faces: WrappedGame["visitors"]["faces"] = [];
    if (top.length) {
      const { data: devs } = await sb.from("developers").select("id, github_login, avatar_url").in("id", top.map(([vid]) => vid));
      const byId = new Map((devs ?? []).map((d: { id: number; github_login: string; avatar_url: string | null }) => [d.id, d]));
      faces = top.flatMap(([vid, n]) => {
        const d = byId.get(vid);
        return d ? [{ login: d.github_login, avatarUrl: d.avatar_url ?? `https://github.com/${d.github_login}.png`, days: n }] : [];
      });
    }
    return {
      visitors: { n: days.size, faces },
      visited: new Set((visits.data ?? []).map((r: { building_id: number }) => r.building_id)).size,
      raids,
      raidWins,
      raided,
      floors: (floorRows.data ?? []).reduce((s: number, r: { floors: number | null }) => s + (r.floors ?? 0), 0),
      demolished,
      fellTo,
      xp: { level, levelJan: Math.min(level, levelFromXp(Math.max(0, xpTotal - xpYear))), year: xpYear, total: xpTotal },
    };
  } catch (err) {
    console.error("wrapped game failed", login, err instanceof Error ? err.message : err);
    return null;
  }
}
