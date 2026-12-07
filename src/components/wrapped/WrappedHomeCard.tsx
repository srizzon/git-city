"use client";

import Link from "next/link";
import { track } from "@/lib/wrapped-track";
import { WRAPPED_YEAR } from "@/lib/wrapped-shared";

// The city home's top banner: Git City Wrapped in one line. A small contribution graph in the
// Wrapped's lime, the name, and the way in; the lime frame makes it the thing to click.

const LIME = "#c8e64a";
const LV = ["#1e1e24", "#3d4a14", "#6b8418", "#a3c22e", LIME];
const COLS = 7;
const ROWS = 3;

// A fixed graph, the same on server and client: busier towards the end of the year.
const GRID = Array.from({ length: COLS * ROWS }, (_, i) => {
  const col = i % COLS;
  const h = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  const r = h - Math.floor(h);
  const busy = 0.3 + (col / COLS) * 0.6;
  return r > busy + 0.15 ? 0 : r > busy ? 1 : r > busy * 0.6 ? 2 : r > busy * 0.3 ? 3 : 4;
});

export default function WrappedHomeCard() {
  return (
    <Link href="/wrapped" onClick={() => track("home_card_clicked")} className="group block w-full max-w-md">
      <div className="flex items-center gap-3 border-[2px] bg-bg/90 py-2 pl-2.5 pr-2 backdrop-blur-sm" style={{ borderColor: LIME, boxShadow: "3px 3px 0 0 #6b8418" }}>
        <div className="grid shrink-0 gap-[2px]" style={{ gridTemplateColumns: `repeat(${COLS}, 6px)` }} aria-hidden>
          {GRID.map((lv, i) => (
            <span key={i} className="h-[6px] w-[6px]" style={{ backgroundColor: LV[lv] }} />
          ))}
        </div>
        <p className="min-w-0 flex-1 truncate text-left text-[11px] text-cream sm:text-xs sm:tracking-wider">
          <span className="max-[359px]:hidden">Git City </span><span style={{ color: LIME }}>Wrapped {WRAPPED_YEAR}</span>
        </p>
        <span className="shrink-0 px-2.5 py-1.5 text-[9px] text-bg transition-colors group-hover:bg-cream sm:text-[10px]" style={{ backgroundColor: LIME }}>
          <span className="sm:hidden">Unwrap &rarr;</span>
          <span className="hidden sm:inline">Unwrap yours &rarr;</span>
        </span>
      </div>
    </Link>
  );
}
