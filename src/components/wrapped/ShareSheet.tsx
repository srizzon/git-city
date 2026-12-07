"use client";

import { useState } from "react";
import { shareText, type WrappedAccent, type WrappedData, type WrappedStyle } from "@/lib/wrapped-shared";

// Where to post the link. The link previews as the dev's own card. `url` can differ per place
// (a function of the place's name), so each link says where it was shared.
export function shareTargets(url: string | ((place: string) => string), text: string) {
  const t = encodeURIComponent(text);
  const at = (place: string) => {
    const link = typeof url === "string" ? url : url(place.toLowerCase());
    return { u: encodeURIComponent(link), both: encodeURIComponent(`${text} ${link}`) };
  };
  const x = at("X"), li = at("LinkedIn"), wa = at("WhatsApp"), rd = at("Reddit"), th = at("Threads"), bs = at("Bluesky");
  return [
    { name: "X", href: `https://x.com/intent/post?text=${t}&url=${x.u}` },
    { name: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${li.u}` },
    { name: "WhatsApp", href: `https://wa.me/?text=${wa.both}` },
    { name: "Reddit", href: `https://www.reddit.com/submit?url=${rd.u}&title=${t}` },
    { name: "Threads", href: `https://www.threads.net/intent/post?text=${th.both}` },
    { name: "Bluesky", href: `https://bsky.app/intent/compose?text=${bs.both}` },
  ];
}

export function CopyButton({ value, label, doneLabel = "Copied", className, onCopy }: { value: string; label: string; doneLabel?: string; className?: string; onCopy?: () => void }) {
  const [done, setDone] = useState(false);
  return (
    <button
      onClick={async () => {
        await navigator.clipboard.writeText(value).catch(() => {});
        onCopy?.();
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
      className={className}
    >
      {done ? doneLabel : label}
    </button>
  );
}

export default function ShareSheet({
  data,
  style,
  accent,
  onClose,
}: {
  data: WrappedData;
  style: WrappedStyle;
  accent: WrappedAccent;
  onClose: () => void;
}) {
  const origin = typeof window !== "undefined" ? window.location.origin : "https://thegitcity.com";
  const url = `${origin}/wrapped/${data.login}`;
  const img = `${origin}/api/wrapped/${data.login}/card?style=${style}&accent=${accent}`;
  const readme = `[![My ${data.year} on GitHub](${img})](${url})`;

  return (
    <div
      className="absolute inset-0 z-10 flex items-end bg-bg/80"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <div
        className="w-full space-y-5 border-t-[3px] border-border bg-bg p-5"
        style={{ animation: "fade-in 200ms ease-out both" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <p className="text-lg text-cream">Share</p>
          <button onClick={onClose} aria-label="Close" className="text-muted hover:text-cream">
            &times;
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {shareTargets(url, shareText(data)).map((s) => (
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
        <CopyButton value={url} label="Copy link" className="w-full bg-lime py-3 text-sm text-bg transition-colors hover:bg-cream" />
        <p className="text-xs leading-relaxed text-muted normal-case">The link opens your story. Its preview is your card.</p>

        <div className="space-y-2 border-t-[3px] border-border pt-4">
          <p className="text-xs text-muted">Put it in your GitHub README</p>
          <div className="flex gap-2">
            <code className="min-w-0 flex-1 truncate border-[3px] border-border bg-bg-raised px-2 py-2 text-[11px] text-cream normal-case">
              {readme}
            </code>
            <CopyButton value={readme} label="Copy" className="border-[3px] border-lime px-3 text-xs text-lime hover:bg-lime hover:text-bg" />
          </div>
        </div>
      </div>
    </div>
  );
}
