import "server-only";
import { unstable_cache } from "next/cache";
import { getSupabaseAdmin } from "@/lib/supabase";
import { createDeveloperFromGitHub } from "@/lib/create-developer";
import { assignCityLot, getCityLot } from "@/lib/city-lots";
import type { WrappedCity } from "@/lib/wrapped-shared";

// Opening anyone's Wrapped puts their building in the city. New buildings are
// capped per visitor (same add_requests budget as the city's lookups) so the
// page can't be used to mass-create rows.

const PER_HOUR = 10;

async function hashKey(key: string): Promise<string> {
  const data = new TextEncoder().encode(key + (process.env.SUPABASE_SERVICE_ROLE_KEY ?? ""));
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function buildingExists(login: string): Promise<boolean> {
  const { data } = await getSupabaseAdmin()
    .from("developers")
    .select("id")
    .eq("github_login", login.toLowerCase())
    .maybeSingle();
  return !!data;
}

/** Creates the building if it is missing. Returns true when it now exists. */
export async function ensureWrappedBuilding(login: string, visitorKey: string): Promise<boolean> {
  if (await buildingExists(login)) return true;
  const sb = getSupabaseAdmin();
  const ipHash = await hashKey(visitorKey);
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count } = await sb
    .from("add_requests")
    .select("*", { count: "exact", head: true })
    .eq("ip_hash", ipHash)
    .gte("created_at", since);
  if ((count ?? 0) >= PER_HOUR) return false;
  await sb.from("add_requests").insert({ ip_hash: ipHash });
  try {
    const created = await createDeveloperFromGitHub(login);
    await assignCityLot(sb, created.id);
    return true;
  } catch (err) {
    console.error("wrapped: building create failed", login, err instanceof Error ? err.message : err);
    return false;
  }
}

// ─── Opens (migration 195) ────────────────────────────────────
// Both helpers tolerate the table being absent: the page works before 195 is applied.

/** `self`: the visitor opened the login they typed as their own (migration 198), which is what
 * puts a dev in the ranking. */
export async function recordWrappedOpen(login: string, year: number, avatarUrl: string | null, contributions: number, self: boolean): Promise<void> {
  const sb = getSupabaseAdmin();
  let { error } = await sb.rpc("record_wrapped_open", { p_login: login, p_year: year, p_avatar: avatarUrl, p_contributions: contributions, p_self: self });
  // Before migration 198 only the four-argument version exists.
  if (error && /Could not find|does not exist/i.test(error.message)) {
    ({ error } = await sb.rpc("record_wrapped_open", { p_login: login, p_year: year, p_avatar: avatarUrl, p_contributions: contributions }));
  }
  // Before migration 197 only the three-argument version exists.
  if (error && /Could not find|does not exist/i.test(error.message)) {
    ({ error } = await sb.rpc("record_wrapped_open", { p_login: login, p_year: year, p_avatar: avatarUrl }));
  }
  if (error && !/does not exist|Could not find/i.test(error.message)) {
    console.error("wrapped: record open failed", error.message);
  }
}

// ─── Ranking (migration 197): every opened Wrapped, by the contributions it showed ───

export interface RankRow {
  login: string;
  avatar: string;
  contributions: number;
}

/** The top of the ranking. Empty before migration 197 (the page and section then hide). */
export const getWrappedRanking = unstable_cache(
  async (year: number, limit: number): Promise<RankRow[]> => {
    const { data, error } = await getSupabaseAdmin()
      .from("wrapped_opens")
      .select("login, avatar_url, contributions")
      .eq("year", year)
      .not("self_at", "is", null)
      .gt("contributions", 0)
      .order("contributions", { ascending: false })
      .order("first_at", { ascending: true })
      .limit(limit);
    if (error || !data) return [];
    return (data as { login: string; avatar_url: string | null; contributions: number }[]).map((r) => ({
      login: r.login,
      avatar: r.avatar_url ?? `https://github.com/${r.login}.png?size=96`,
      contributions: r.contributions,
    }));
  },
  ["wrapped-ranking"],
  { revalidate: 60 },
);

/** One dev's place: how many have more contributions, plus one, and the dev right above them.
 * Null when they're not in it. */
export async function getWrappedRank(login: string, year: number): Promise<{ rank: number; of: number; contributions: number; above: { login: string; contributions: number } | null } | null> {
  const sb = getSupabaseAdmin();
  const { data } = await sb.from("wrapped_opens").select("contributions").eq("login", login.toLowerCase()).eq("year", year).not("self_at", "is", null).maybeSingle();
  const mine = (data as { contributions: number | null } | null)?.contributions;
  if (!mine) return null;
  const [above, all, next] = await Promise.all([
    sb.from("wrapped_opens").select("login", { count: "exact", head: true }).eq("year", year).not("self_at", "is", null).gt("contributions", mine),
    sb.from("wrapped_opens").select("login", { count: "exact", head: true }).eq("year", year).not("self_at", "is", null).gt("contributions", 0),
    sb.from("wrapped_opens").select("login, contributions").eq("year", year).not("self_at", "is", null).gt("contributions", mine).order("contributions", { ascending: true }).limit(1).maybeSingle(),
  ]);
  if (above.error || all.error) return null;
  return { rank: (above.count ?? 0) + 1, of: all.count ?? 0, contributions: mine, above: (next.data as { login: string; contributions: number } | null) ?? null };
}

export interface WrappedProof {
  total: number;
  latest: { login: string; avatar_url: string | null }[];
}

export async function getWrappedProof(year: number): Promise<WrappedProof | null> {
  const sb = getSupabaseAdmin();
  const [{ count, error }, { data }] = await Promise.all([
    sb.from("wrapped_opens").select("login", { count: "exact", head: true }).eq("year", year),
    sb.from("wrapped_opens").select("login, avatar_url").eq("year", year).order("first_at", { ascending: false }).limit(60),
  ]);
  if (error || !count) return null;
  return { total: count, latest: data ?? [] };
}

// ─── The dev's place in the city (migration 196 for the resident number) ───

export async function getWrappedCity(login: string): Promise<WrappedCity> {
  const sb = getSupabaseAdmin();
  const byLogin = (cols: string) => sb.from("developers").select(cols).eq("github_login", login.toLowerCase()).maybeSingle();
  // Before migration 196 the column is missing: fall back so the lot still shows.
  let res = await byLogin("id, resident_no, claimed_at");
  if (res.error) res = await byLogin("id, claimed_at");
  const data = res.data as { id: number; resident_no?: number | null; claimed_at: string | null } | null;
  if (!data) return { resident: null, lot: null };
  const lot = await getCityLot(sb, data.id);
  return {
    resident: data.resident_no && data.claimed_at ? { no: data.resident_no, since: data.claimed_at } : null,
    lot: lot ? { x: lot.x, z: lot.z, downtown: lot.downtown } : null,
  };
}

/** Every building in Git City, for the founder's letter at the end of the Wrapped. Counted at most
 * every ten minutes: a head count over developers isn't free, and the letter only needs it close. */
export const getCityDevCount = unstable_cache(
  async (): Promise<number> => {
    const { count, error } = await getSupabaseAdmin().from("developers").select("id", { count: "exact", head: true });
    if (error || count == null) throw new Error("city dev count failed");
    return count;
  },
  ["wrapped-city-devs"],
  { revalidate: 600 },
);
