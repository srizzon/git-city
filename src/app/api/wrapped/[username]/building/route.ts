import { NextResponse } from "next/server";
import { normalizeLogin } from "@/lib/wrapped";
import { ensureWrappedBuilding } from "@/lib/wrapped-building";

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
  const ok = await ensureWrappedBuilding(login, key);
  return NextResponse.json({ ok });
}
