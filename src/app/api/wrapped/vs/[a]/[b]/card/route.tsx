import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getWrapped } from "@/lib/wrapped";
import { wrappedVsCard } from "@/lib/og/wrappedCard";

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ a: string; b: string }> }) {
  const { a, b } = await params;
  let pair;
  try {
    pair = await Promise.all([getWrapped(a), getWrapped(b)]);
  } catch (err) {
    return new Response(err instanceof Error ? err.message : "Failed", { status: 404 });
  }
  const font = await readFile(join(process.cwd(), "public/fonts/Silkscreen-Regular.ttf"));
  const res = new ImageResponse(wrappedVsCard(pair[0], pair[1]), {
    width: 1200,
    height: 630,
    fonts: [{ name: "Silkscreen", data: font, style: "normal", weight: 400 }],
  });
  res.headers.set("Cache-Control", "public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400");
  return res;
}
