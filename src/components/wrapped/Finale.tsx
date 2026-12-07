"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { normalizeLogin } from "@/lib/wrapped-shared";
import { tr } from "./px/core";
import { track } from "@/lib/wrapped-track";
import BackToWrapped from "./BackToWrapped";

// The end of the Wrapped has one job: share it. Your card on show and one button that opens
// every card to post. Sent here to compare with someone (the landing's wall or famous devs),
// that comparison is the second button. Then, small: watch again, or back to the landing.
// Laid out in 360x640 units.

const stop = (e: React.SyntheticEvent) => e.stopPropagation();
// Inline, because the stage's stylesheet dresses every button the same (wpx.css beats utility classes).
const PRIMARY = { background: "#c8e64a", borderColor: "#c8e64a", color: "#0d0d0f", padding: "12px 0", fontSize: 12 };
const PLAIN = { background: "transparent", border: 0, padding: 0, fontSize: 11, color: "inherit" };

export default function Finale({
  login,
  year,
  cover,
  onShare,
  onReplay,
  self,
}: {
  login: string;
  year: number;
  /** Your card, drawn, as an image URL (null while it draws or when there is none). */
  cover: string | null;
  onShare?: () => void;
  onReplay: () => void;
  self?: boolean;
}) {
  const router = useRouter();
  // Sent here from the landing to compare with someone: that's the second thing to do.
  const [vs] = useState(() => normalizeLogin(typeof window === "undefined" ? "" : (new URLSearchParams(window.location.search).get("vs") ?? "")));
  const other = vs && vs !== login.toLowerCase() ? vs : null;

  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center bg-[#0d0d0f] px-7 pt-[84px]" onPointerDown={stop} onPointerUp={stop}>
      <p className="text-[12px] text-[#8c8c9c]" style={{ letterSpacing: 2 }}>
        {tr(`That was your ${year}.`, `Esse foi o seu ${year}.`)}
      </p>

      <div className="mt-5 h-[320px] w-[180px] border-[3px] border-[#2a2a30] bg-[#0d0d0f]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {cover && <img src={cover} alt="" className="h-full w-full" />}
      </div>

      {onShare && (
        <button onClick={onShare} style={PRIMARY} className="mt-6 w-full transition-[filter,transform] duration-150 ease-out hover:brightness-110 active:scale-[0.97]">
          {tr("Share my Wrapped", "Compartilhar meu Wrapped")}
        </button>
      )}
      {other && (
        <button onClick={() => {
          track("compare_clicked", { from: "finale", login: login.toLowerCase(), other, self });
          router.push(`/wrapped/vs/${login.toLowerCase()}/${other}`);
        }} style={{ padding: "10px 0", fontSize: 11 }} className="mt-3 w-full">
          {tr(`Compare with @${other}`, `Comparar com @${other}`)}
        </button>
      )}

      <div className="mt-auto mb-10 flex items-center gap-3 text-[11px] text-[#8c8c9c]">
        <button onClick={onReplay} style={PLAIN} className="underline underline-offset-4 hover:text-[#e8dcc8]">
          {tr("Watch again", "Ver de novo")}
        </button>
        <span aria-hidden>·</span>
        <BackToWrapped onClick={() => track("back_to_landing_clicked", { from: "finale", login: login.toLowerCase(), self })} className="underline underline-offset-4 hover:text-[#e8dcc8]">
          {tr("Back to Wrapped", "Voltar pro Wrapped")}
        </BackToWrapped>
      </div>
    </div>
  );
}
