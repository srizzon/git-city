import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { type NextRequest } from "next/server";
import { getWrapped, WrappedError } from "@/lib/wrapped";
import {
  wrappedCard,
  wrappedOg,
  WRAPPED_ACCENTS,
  WRAPPED_FORMATS,
  WRAPPED_STYLES,
  type WrappedAccent,
  type WrappedFormat,
  type WrappedStyle,
} from "@/lib/og/wrappedCard";

export const runtime = "nodejs";

function pick<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return value && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const q = req.nextUrl.searchParams;
  const style = pick<WrappedStyle | "og">(q.get("style"), [...WRAPPED_STYLES, "og"], "bento");
  const accent = pick<WrappedAccent>(q.get("accent"), Object.keys(WRAPPED_ACCENTS) as WrappedAccent[], "lime");
  const format = pick<WrappedFormat>(q.get("format"), Object.keys(WRAPPED_FORMATS) as WrappedFormat[], "card");

  let data;
  try {
    data = await getWrapped(username);
  } catch (err) {
    const status = err instanceof WrappedError && err.code === "not_found" ? 404 : 502;
    return new Response(err instanceof Error ? err.message : "Failed", { status });
  }

  const font = await readFile(join(process.cwd(), "public/fonts/Silkscreen-Regular.ttf"));
  const size = style === "og" ? { width: 1200, height: 630 } : { width: WRAPPED_FORMATS[format].w, height: WRAPPED_FORMATS[format].h };
  const res = new ImageResponse(style === "og" ? wrappedOg(data) : wrappedCard(data, style, accent, format), {
    ...size,
    fonts: [{ name: "Silkscreen", data: font, style: "normal", weight: 400 }],
  });
  res.headers.set("Cache-Control", "public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400");
  if (q.get("download")) {
    res.headers.set("Content-Disposition", `attachment; filename="gitcity-wrapped-${data.login}-${style}.png"`);
  }
  return res;
}
