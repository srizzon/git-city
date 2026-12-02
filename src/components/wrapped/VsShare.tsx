"use client";

import { useSyncExternalStore } from "react";
import { shareTargets, CopyButton } from "./ShareSheet";

export default function VsShare({ a, b, headline }: { a: string; b: string; headline: string }) {
  // Server renders the prod origin; the client swaps in its own after hydration.
  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => "https://thegitcity.com",
  );
  const url = `${origin}/wrapped/vs/${a}/${b}`;
  const img = `/api/wrapped/vs/${a}/${b}/card`;
  const text = `@${a} vs @${b} on GitHub this year: ${headline}. Who's next?`;
  return (
    <div className="space-y-4">
      <p className="text-center text-xs text-muted">Share the result</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={img} alt={`@${a} vs @${b}`} width={1200} height={630} className="w-full border-[3px] border-border" />
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {shareTargets(url, text).map((s) => (
          <a
            key={s.name}
            href={s.href}
            target="_blank"
            rel="noopener noreferrer"
            className="border-[3px] border-border py-2 text-center text-xs text-cream transition-colors hover:border-cream"
          >
            {s.name}
          </a>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <CopyButton value={url} label="Copy link" className="bg-lime py-3 text-sm text-bg transition-colors hover:bg-cream" />
        <a href={img} download={`gitcity-${a}-vs-${b}.png`} className="border-[3px] border-border py-2.5 text-center text-sm text-cream transition-colors hover:border-cream">
          Save image
        </a>
      </div>
    </div>
  );
}
