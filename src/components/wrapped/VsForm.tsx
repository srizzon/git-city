"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { normalizeLogin } from "@/lib/wrapped-shared";

const input =
  "min-w-0 flex-1 border-[3px] border-border bg-bg-raised px-3 py-2.5 text-sm text-cream normal-case placeholder:text-dim focus:border-cream focus:outline-none";

export default function VsForm({ initialA = "" }: { initialA?: string }) {
  const router = useRouter();
  const [a, setA] = useState(initialA);
  const [b, setB] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const x = normalizeLogin(a);
    const y = normalizeLogin(b);
    if (!x || !y) return setError("Two GitHub usernames.");
    if (x === y) return setError("Pick two different devs.");
    router.push(`/wrapped/vs/${x}/${y}`);
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input value={a} onChange={(e) => setA(e.target.value)} placeholder="@you" aria-label="Your GitHub username" className={input} />
        <span className="text-center text-xs text-dim">vs</span>
        <input value={b} onChange={(e) => setB(e.target.value)} placeholder="@a-friend" aria-label="A friend's GitHub username" className={input} />
        <button type="submit" className="bg-lime px-5 py-3 text-sm text-bg transition-colors hover:bg-cream">
          Compare &rarr;
        </button>
      </div>
      {error && <p className="text-xs text-red-400 normal-case">{error}</p>}
    </form>
  );
}
