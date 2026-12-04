import Link from "next/link";
import { WRAPPED_YEAR } from "@/lib/wrapped-shared";

// The city home's top card: Git City Wrapped as a poster. A contribution graph in the Wrapped's
// lime, the name big, the last faces who opened theirs, and the way in.

export interface WrappedTeaser {
  total: number;
  faces: { login: string; avatar: string }[];
}

const LIME = "#c8e64a";
const LV = ["#1e1e24", "#3d4a14", "#6b8418", "#a3c22e", LIME];
const COLS = 30;
const ROWS = 5;

// A fixed graph, the same on server and client: busier towards the end of the year.
const GRID = Array.from({ length: COLS * ROWS }, (_, i) => {
  const col = i % COLS;
  const h = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  const r = h - Math.floor(h);
  const busy = 0.25 + (col / COLS) * 0.6;
  return r > busy + 0.15 ? 0 : r > busy ? 1 : r > busy * 0.6 ? 2 : r > busy * 0.3 ? 3 : 4;
});

export default function WrappedHomeCard({ teaser }: { teaser: WrappedTeaser | null }) {
  return (
    <Link href="/wrapped" className="group block w-full max-w-sm">
      <div className="border-[3px] bg-bg/90 p-4 text-left backdrop-blur-sm transition-colors" style={{ borderColor: LIME, boxShadow: `4px 4px 0 0 #6b8418` }}>
        <div className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }} aria-hidden>
          {GRID.map((lv, i) => (
            <span key={i} className="aspect-square" style={{ backgroundColor: LV[lv] }} />
          ))}
        </div>
        <div className="mt-4 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[9px] tracking-[0.2em] text-cream/70">GIT CITY</p>
            <p className="mt-1 text-2xl leading-none" style={{ color: LIME }}>
              WRAPPED <span className="text-cream">{WRAPPED_YEAR}</span>
            </p>
          </div>
          <span className="shrink-0 px-3 py-2 text-[10px] text-bg transition-colors group-hover:bg-cream" style={{ backgroundColor: LIME }}>
            Unwrap yours &rarr;
          </span>
        </div>
        {teaser && teaser.faces.length > 0 && (
          <div className="mt-3 flex items-center gap-2">
            <div className="flex gap-1">
              {teaser.faces.slice(0, 6).map((f) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={f.login} src={f.avatar} alt="" width={18} height={18} className="h-[18px] w-[18px] border border-border bg-bg-raised" />
              ))}
            </div>
            {/* A small count reads as nobody came: it shows from 100 up. */}
            <span className="text-[9px] text-cream/50 normal-case">{teaser.total >= 100 ? `${teaser.total.toLocaleString("en-US")} devs already unwrapped` : "just unwrapped"}</span>
          </div>
        )}
      </div>
    </Link>
  );
}
