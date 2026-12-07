"use client";

import { useParams } from "next/navigation";
import "./px/wpx.css";

// Every Wrapped wait looks the same: the Git City mark (or the two devs being compared) over a
// year of squares lighting up, and one line saying what is loading.

export function LoadingMark({ label, faces }: { label: string; faces?: string[] }) {
  return (
    <div className="flex flex-col items-center justify-center gap-6 font-pixel uppercase">
      {faces?.length ? (
        <div className="mb-4 flex items-center gap-4">
          {faces.map((login, i) => (
            <span key={login} className="flex items-center gap-4">
              {i > 0 && <span className="text-[12px] text-[#8c8c9c]">vs</span>}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`https://github.com/${login}.png?size=96`} alt={`@${login}`} width={48} height={48} className="h-12 w-12 border-[3px] border-[#2a2a30] bg-[#1e1e24] object-cover" />
            </span>
          ))}
        </div>
      ) : (
        // The Git City mark, as on the app icon: GIT in cream over CITY in lime.
        <div className="mb-4 flex flex-col items-center gap-2 font-bold leading-none" style={{ fontSize: 24, letterSpacing: 6, paddingLeft: 6 }}>
          <span className="text-[#e8dcc8]">Git</span>
          <span className="text-[#c8e64a]">City</span>
        </div>
      )}
      <div className="grid gap-[3px]" style={{ gridTemplateColumns: "repeat(13, 10px)" }}>
        {Array.from({ length: 91 }, (_, j) => (
          <i key={j} className="wpx-load block h-[10px] w-[10px]" style={{ animationDelay: `${(j % 13) * 0.09 + Math.floor(j / 13) * 0.03}s` }} />
        ))}
      </div>
      <p className="text-[12px] text-[#8c8c9c]" style={{ letterSpacing: 2 }}>
        {label}
      </p>
    </div>
  );
}

/** A route's loading screen. `vs`: the two devs from the URL are shown instead of the mark. */
export default function WrappedLoading({ label, vs }: { label: string; vs?: boolean }) {
  const p = useParams<{ a?: string; b?: string }>();
  const faces = vs && p.a && p.b ? [p.a, p.b].map((s) => decodeURIComponent(s).replace(/^@/, "").toLowerCase()) : undefined;
  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-bg px-4">
      <LoadingMark label={label} faces={faces} />
    </main>
  );
}
