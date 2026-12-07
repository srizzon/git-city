"use client";

import Link from "next/link";

// A link back to the landing that, when the visitor just came from it, goes back in history
// instead, so the landing opens where they left it rather than at the top.

interface NavEntry {
  url: string | null;
  index: number;
}
interface Nav {
  currentEntry: NavEntry | null;
  entries(): NavEntry[];
}

function cameFromLanding() {
  const nav = (window as unknown as { navigation?: Nav }).navigation;
  const cur = nav?.currentEntry;
  if (!nav || !cur || cur.index < 1) return false;
  const prev = nav.entries()[cur.index - 1];
  if (!prev?.url) return false;
  const u = new URL(prev.url);
  return u.origin === window.location.origin && u.pathname === "/wrapped";
}

export default function BackToWrapped({ className, onClick, children }: { className?: string; onClick?: () => void; children: React.ReactNode }) {
  return (
    <Link
      href="/wrapped"
      className={className}
      onClick={(e) => {
        onClick?.();
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        if (!cameFromLanding()) return;
        e.preventDefault();
        window.history.back();
      }}
    >
      {children}
    </Link>
  );
}
