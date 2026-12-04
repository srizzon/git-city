"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { normalizeLogin } from "@/lib/wrapped-shared";
import { tr } from "./px/core";

// The end of the Wrapped, after the cards: bring someone in (compare with a friend, play in a
// town), watch it again or open your cards, and the way back to the Wrapped's page. Laid out in 360x640 units.

const btn = "border-[3px] px-3 py-2 text-[11px]";
const stop = (e: React.SyntheticEvent) => e.stopPropagation();

export default function Finale({
  login,
  onReplay,
  onCards,
}: {
  login: string;
  onReplay: () => void;
  onCards?: () => void;
}) {
  const router = useRouter();
  // Sent here from the landing's wall to compare with someone: their login waits in the box.
  const [friend, setFriend] = useState(() => (typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("vs") ?? ""));
  const [error, setError] = useState(false);

  function compare(e: React.FormEvent) {
    e.preventDefault();
    const b = normalizeLogin(friend);
    if (!b || b === login.toLowerCase()) return setError(true);
    router.push(`/wrapped/vs/${login.toLowerCase()}/${b}`);
  }

  return (
    <div className="absolute inset-0 z-20 flex flex-col bg-[#0d0d0f] px-7 pt-[88px]" onPointerDown={stop} onPointerUp={stop}>
      <p className="text-[12px] text-[#8c8c9c]" style={{ letterSpacing: 2 }}>
        {tr("That was your year.", "Esse foi o seu ano.")}
      </p>
      <p className="mt-3 text-[24px] leading-[1.15] text-[#c8e64a]">{tr("Now bring someone.", "Agora chama alguém.")}</p>

      <form onSubmit={compare} className="mt-7">
        <p className="mb-2 text-[11px] text-[#e8dcc8]" style={{ letterSpacing: 1 }}>
          {tr("Your year vs a friend's", "Seu ano contra o de um amigo")}
        </p>
        <div className="flex gap-2">
          <input
            value={friend}
            onChange={(e) => {
              setFriend(e.target.value);
              setError(false);
            }}
            placeholder={tr("@a-friend", "@um-amigo")}
            aria-label={tr("A friend's GitHub username", "O usuário de um amigo")}
            className="min-w-0 flex-1 border-[3px] border-[#2a2a30] bg-[#161618] px-2 py-2 text-[11px] text-[#e8dcc8] normal-case placeholder:text-[#5a5a64] focus:border-[#e8dcc8] focus:outline-none"
          />
          <button type="submit" className={`${btn} border-[#c8e64a] bg-[#c8e64a] text-[#0d0d0f]`}>
            VS
          </button>
        </div>
        {error && <p className="mt-1 text-[10px] text-[#f27ab8] normal-case">{tr("A friend's GitHub username.", "O usuário do GitHub de um amigo.")}</p>}
      </form>

      <div className="mt-4 flex gap-2">
        <Link href="/towns" className={`${btn} flex-1 border-[#2a2a30] text-center text-[#e8dcc8] hover:border-[#e8dcc8]`}>
          {tr("Play in a town", "Jogar numa town")}
        </Link>
      </div>

      <div className="mt-8 flex gap-2">
        <button onClick={onReplay} className={`${btn} flex-1 border-[#2a2a30] text-[#e8dcc8] hover:border-[#e8dcc8]`}>
          {tr("Watch again", "Ver de novo")}
        </button>
        {onCards && (
          <button onClick={onCards} className={`${btn} flex-1 border-[#2a2a30] text-[#e8dcc8] hover:border-[#e8dcc8]`}>
            {tr("Your cards", "Seus cards")}
          </button>
        )}
      </div>

      {/* The way out: back to the Wrapped's page, where a friend's can be unwrapped too. */}
      <Link href="/wrapped" className="mt-auto mb-10 self-center text-[11px] text-[#8c8c9c] underline underline-offset-4 hover:text-[#e8dcc8]">
        &larr; {tr("Back to Git City Wrapped", "Voltar pro Git City Wrapped")}
      </Link>
    </div>
  );
}
