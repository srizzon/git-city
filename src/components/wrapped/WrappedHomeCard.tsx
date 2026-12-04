import Link from "next/link";
import { WRAPPED_YEAR } from "@/lib/wrapped-shared";

// The city home's top card: Git City Wrapped, with the faces of the last devs who opened theirs.

export interface WrappedTeaser {
  total: number;
  faces: { login: string; avatar: string }[];
}

const LIME = "#c8e64a";

export default function WrappedHomeCard({ teaser }: { teaser: WrappedTeaser | null }) {
  return (
    <Link href="/wrapped" className="group block w-full max-w-sm">
      <div className="border-[2px] border-border bg-bg/80 px-4 py-3 text-left backdrop-blur-sm transition-colors group-hover:border-[#c8e64a]">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-[9px] tracking-wider" style={{ color: LIME }}>
            GIT CITY WRAPPED {WRAPPED_YEAR}
          </span>
          {/* A small count reads as nobody came: it shows from 100 up. */}
          {teaser && teaser.total >= 100 && <span className="text-[9px] text-cream/60">{teaser.total.toLocaleString("en-US")} unwrapped</span>}
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-cream normal-case">Your year in code, as a story you can share.</p>
        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="flex gap-1">
            {(teaser?.faces ?? []).slice(0, 6).map((f) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={f.login} src={f.avatar} alt="" width={20} height={20} className="h-5 w-5 border border-border bg-bg-raised" />
            ))}
          </div>
          <span className="shrink-0 px-3 py-1.5 text-[10px] text-bg transition-colors group-hover:bg-cream" style={{ backgroundColor: LIME }}>
            Unwrap yours &rarr;
          </span>
        </div>
      </div>
    </Link>
  );
}
