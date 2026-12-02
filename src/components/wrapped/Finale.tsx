"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { normalizeLogin } from "@/lib/wrapped-shared";
import type { StoryDef } from "./px/story";
import { tr } from "./px/core";

// The end of the Wrapped, after the cards: bring someone in (compare with a friend, play in a
// town, make a friend's Wrapped), then a way back to any chapter. Laid out in 360x640 units.

const btn = "border-[3px] px-3 py-2 text-[11px]";
const stop = (e: React.SyntheticEvent) => e.stopPropagation();

export default function Finale({
  login,
  chapters,
  onJump,
  onCards,
}: {
  login: string;
  chapters: { s: StoryDef; j: number }[];
  onJump: (j: number) => void;
  onCards: () => void;
}) {
  const router = useRouter();
  const [friend, setFriend] = useState("");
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
        <Link href="/wrapped" className={`${btn} flex-1 border-[#2a2a30] text-center text-[#e8dcc8] hover:border-[#e8dcc8]`}>
          {tr("Unwrap a friend", "Abrir o de um amigo")}
        </Link>
      </div>

      <p className="mt-8 mb-2 text-[11px] text-[#8c8c9c]" style={{ letterSpacing: 1 }}>
        {tr("Watch again", "Ver de novo")}
      </p>
      <div className="grid grid-cols-2 gap-2">
        {chapters.map(({ s, j }, n) => (
          <button key={s.id} onClick={() => onJump(j)} className={`${btn} border-[#2a2a30] text-left text-[#e8dcc8] hover:border-[#e8dcc8]`}>
            {n + 1}. {CHAPTER_NAMES[s.id] ? tr(...CHAPTER_NAMES[s.id]) : s.id}
          </button>
        ))}
        <button onClick={onCards} className={`${btn} border-[#2a2a30] text-left text-[#e8dcc8] hover:border-[#e8dcc8]`}>
          {tr("Your cards", "Seus cards")}
        </button>
      </div>
    </div>
  );
}

const CHAPTER_NAMES: Record<string, [string, string]> = {
  "chapter-1": ["The beginning", "O começo"],
  "chapter-2": ["What you built", "O que você construiu"],
  "chapter-3": ["Your rhythm", "Seu ritmo"],
  "chapter-4": ["The people", "As pessoas"],
  "chapter-5": ["Who you were", "Quem você foi"],
};
