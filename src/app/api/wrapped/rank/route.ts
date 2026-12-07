import { NextResponse } from "next/server";
import { normalizeLogin, WRAPPED_YEAR } from "@/lib/wrapped-shared";
import { getWrappedRank } from "@/lib/wrapped-building";

// The visitor's own place in the Wrapped ranking (/wrapped and /wrapped/ranking show it under the top).
export async function GET(request: Request) {
  const login = normalizeLogin(new URL(request.url).searchParams.get("login") ?? "");
  if (!login) return NextResponse.json({ rank: null }, { status: 400 });
  const r = await getWrappedRank(login, WRAPPED_YEAR).catch(() => null);
  return NextResponse.json(r ? { login, ...r } : { rank: null }, { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } });
}
