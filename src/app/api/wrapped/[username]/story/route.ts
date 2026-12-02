import { NextResponse } from "next/server";
import { getWrappedGame, getWrappedStory } from "@/lib/wrapped-story";

// The story extras, loaded by the player after the page so the first screen doesn't wait on them.

export async function GET(_req: Request, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const [story, game] = await Promise.all([getWrappedStory(username), getWrappedGame(username).catch(() => null)]);
  return NextResponse.json({ story, game }, { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600" } });
}
