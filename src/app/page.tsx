import { createServerSupabase } from "@/lib/supabase-server";
import { isAdminUser } from "@/lib/auth-identity";
import { preload } from "react-dom";
import { snapshotUrl } from "@/lib/city-snapshot-client";
import { SNAPSHOT_V2_PATH } from "@/lib/city-snapshot-format";
import { getTownOfWeek } from "@/lib/towns/weekly";
import { unstable_cache } from "next/cache";
import { getWrappedProof } from "@/lib/wrapped-building";
import { WRAPPED_YEAR } from "@/lib/wrapped-shared";
import type { WrappedTeaser } from "@/components/wrapped/WrappedHomeCard";
import HomeClient from "./_components/home-client";

// The home's Wrapped card: how many opened theirs and the last few faces. Cached, so a busy
// home never counts the table on every visit.
const getWrappedTeaser = unstable_cache(
  async (): Promise<WrappedTeaser | null> => {
    const p = await getWrappedProof(WRAPPED_YEAR);
    if (!p) return null;
    return { total: p.total, faces: p.latest.slice(0, 6).map((d) => ({ login: d.login, avatar: d.avatar_url ?? `https://github.com/${d.login}.png?size=40` })) };
  },
  ["home-wrapped-teaser-v1"],
  { revalidate: 300 },
);

export const dynamic = "force-dynamic";

export default async function HomePage() {
  // The city data is the critical path: start both downloads from the HTML
  // head so they run while the JS bundle is still loading.
  preload(snapshotUrl(SNAPSHOT_V2_PATH), { as: "fetch", crossOrigin: "anonymous" });
  preload("/maps/bay.json", { as: "fetch", crossOrigin: "anonymous" });

  const sb = await createServerSupabase();
  const [{ data: { user } }, townOfWeek, wrapped] = await Promise.all([
    sb.auth.getUser(),
    // The plaza monument's town. A failed read shows the empty monument.
    getTownOfWeek().catch(() => null),
    getWrappedTeaser().catch(() => null),
  ]);

  return <HomeClient isAdmin={isAdminUser(user)} townOfWeek={townOfWeek} wrapped={wrapped} />;
}
