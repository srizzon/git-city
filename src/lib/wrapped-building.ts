import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase";
import { createDeveloperFromGitHub } from "@/lib/create-developer";
import { assignCityLot } from "@/lib/city-lots";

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
