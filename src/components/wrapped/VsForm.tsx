"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { normalizeLogin } from "@/lib/wrapped-shared";
import { getMe } from "@/lib/wrapped-me";
import { track } from "@/lib/wrapped-track";

const input =
  "min-w-0 flex-1 border-[3px] border-border bg-bg-raised px-3 py-2.5 text-sm text-cream normal-case placeholder:text-dim focus:border-cream focus:outline-none";

export default function VsForm({ initialA = "", lang = "en" }: { initialA?: string; lang?: "en" | "pt" }) {
  const t = (en: string, pt: string) => (lang === "pt" ? pt : en);
  const router = useRouter();
  const [a, setA] = useState(initialA);
  const [b, setB] = useState("");
  const [error, setError] = useState<string | null>(null);
  // True until the comparison page has loaded: the button says so instead of sitting still.
  const [busy, go] = useTransition();
  // Whoever unwrapped theirs here starts on their own side.
  useEffect(() => {
    const me = getMe();
    if (me && !initialA) setA(me);
  }, [initialA]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const x = normalizeLogin(a);
    const y = normalizeLogin(b);
    if (!x || !y) {
      track("vs_submitted", { where: "vs_page", ok: false, error: "missing", lang });
      return setError(t("Two GitHub usernames.", "Dois usuários do GitHub."));
    }
    if (x === y) {
      track("vs_submitted", { where: "vs_page", ok: false, error: "same", lang });
      return setError(t("Pick two different devs.", "Escolha dois devs diferentes."));
    }
    track("vs_submitted", { where: "vs_page", ok: true, a: x, b: y, a_is_me: x === getMe(), lang });
    setError(null);
    go(() => router.push(`/wrapped/vs/${x}/${y}`));
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input value={a} onChange={(e) => setA(e.target.value)} placeholder={t("@you", "@voce")} aria-label={t("Your GitHub username", "Seu usuário do GitHub")} className={input} />
        <span className="text-center text-xs text-dim">vs</span>
        <input value={b} onChange={(e) => setB(e.target.value)} placeholder={t("@a-friend", "@um-amigo")} aria-label={t("A friend's GitHub username", "O usuário de um amigo")} className={input} />
        <button type="submit" disabled={busy} aria-busy={busy} className="bg-lime px-5 py-3 text-sm text-bg transition-[background-color,transform] duration-150 ease-out hover:bg-cream active:scale-[0.97] disabled:animate-pulse disabled:hover:bg-lime">
          {busy ? t("Comparing…", "Comparando…") : <>{t("Compare", "Comparar")} &rarr;</>}
        </button>
      </div>
      {error && <p className="text-xs text-red-400 normal-case">{error}</p>}
    </form>
  );
}
