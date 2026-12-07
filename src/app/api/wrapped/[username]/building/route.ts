import { NextResponse } from "next/server";
import { after } from "next/server";
import { getWrapped, normalizeLogin } from "@/lib/wrapped";
import { ensureWrappedBuilding, getWrappedCity, recordWrappedOpen } from "@/lib/wrapped-building";

export const maxDuration = 60;

// Called by the Wrapped page once it has loaded (not on render, so link
// crawlers never create buildings).
export async function POST(request: Request, { params }: { params: Promise<{ username: string }> }) {
  const login = normalizeLogin((await params).username);
  if (!login) return NextResponse.json({ ok: false }, { status: 400 });
  const key =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";
  // Whether the visitor opened the login they typed as their own (the ranking counts only those).
  const self = await request.json().then((b: { self?: unknown }) => b?.self === true).catch(() => false);
  const ok = await ensureWrappedBuilding(login, key);
  // Count the open for /wrapped's counter (cached data, no extra GitHub call).
  after(async () => {
    const data = await getWrapped(login).catch(() => null);
    if (data) await recordWrappedOpen(data.login.toLowerCase(), data.year, data.avatarUrl, data.contributions, self);
  });
  // The page shows the lot (Address card) even when the building was just created.
  const city = ok ? await getWrappedCity(login).catch(() => null) : null;
  return NextResponse.json({ ok, city });
}
