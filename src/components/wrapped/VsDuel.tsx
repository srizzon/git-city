"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { normalizeLogin } from "@/lib/wrapped-shared";
import { getMe } from "@/lib/wrapped-me";
import { track } from "@/lib/wrapped-track";

// The landing's Head to head: two face slots with VS between them. Typing a username fills
// its slot with that dev's face, so the form reads as the duel it starts.

type Lang = "en" | "pt";

function useDebounced(s: string, ms = 350) {
  const [v, setV] = useState(s);
  useEffect(() => {
    const id = setTimeout(() => setV(s), ms);
    return () => clearTimeout(id);
  }, [s, ms]);
  return v;
}

function Slot({ login, label, mine, missing }: { login: string | null; label: string; mine?: boolean; missing: string }) {
  // A username GitHub doesn't know has no picture: the slot says so instead of a broken image.
  const [bad, setBad] = useState<string | null>(null);
  const shown = login && bad !== login ? login : null;
  return (
    <div className={`relative aspect-square w-full border-[3px] ${shown ? (mine ? "border-lime" : "border-cream") : "border-dashed border-border"} bg-bg-raised`}>
      {shown ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={shown} src={`https://github.com/${shown}.png?size=240`} alt="" onError={() => setBad(shown)} className="h-full w-full object-cover [image-rendering:pixelated]" />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center text-5xl text-border">?</span>
      )}
      <span className="absolute inset-x-0 -bottom-8 truncate text-center text-xs text-muted normal-case">{login ? (bad === login ? missing : `@${login}`) : label}</span>
    </div>
  );
}

export default function VsDuel({ lang, title, sub }: { lang: Lang; title: string; sub: string }) {
  const t = (en: string, pt: string) => (lang === "pt" ? pt : en);
  const router = useRouter();
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, go] = useTransition();
  // Whoever unwrapped theirs here starts on their own side.
  useEffect(() => {
    const me = getMe();
    if (me) setA(me);
  }, []);
  const la = normalizeLogin(useDebounced(a));
  const lb = normalizeLogin(useDebounced(b));
  const missing = t("Not on GitHub", "Não está no GitHub");
  const input = "w-full min-w-0 border-[3px] border-border bg-bg-raised px-1.5 py-2.5 text-center text-xs sm:px-3 sm:text-sm text-cream normal-case placeholder:text-dim focus:border-cream focus:outline-none";

  return (
    <form
      className="mx-auto max-w-2xl text-center"
      onSubmit={(e) => {
        e.preventDefault();
        const x = normalizeLogin(a), y = normalizeLogin(b);
        if (!x || !y) {
          track("vs_submitted", { where: "landing", ok: false, error: "missing", lang });
          return setErr(t("Two GitHub usernames.", "Dois usuários do GitHub."));
        }
        if (x === y) {
          track("vs_submitted", { where: "landing", ok: false, error: "same", lang });
          return setErr(t("Pick two different devs.", "Escolha dois devs diferentes."));
        }
        track("vs_submitted", { where: "landing", ok: true, a: x, b: y, a_is_me: x === getMe(), lang });
        setErr(null);
        go(() => router.push(`/wrapped/vs/${x}/${y}`));
      }}
    >
      <h2 className="text-3xl leading-tight text-cream sm:text-5xl">{title}</h2>
      <p className="mt-4 text-sm leading-relaxed text-muted normal-case sm:text-base">{sub}</p>
      <div className="mx-auto mt-10 grid max-w-xl grid-cols-[1fr_auto_1fr] items-center gap-x-4 gap-y-12 sm:gap-x-8">
        <Slot login={la} label={t("You", "Você")} mine missing={missing} />
        <span className="text-2xl text-dim sm:text-4xl">vs</span>
        <Slot login={lb} label={t("A friend", "Um amigo")} missing={missing} />
        <input value={a} onChange={(e) => setA(e.target.value)} placeholder={t("@you", "@voce")} aria-label={t("Your GitHub username", "Seu usuário do GitHub")} className={input} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
        <span className="invisible text-2xl sm:text-4xl" aria-hidden>vs</span>
        <input value={b} onChange={(e) => setB(e.target.value)} placeholder={t("@a-friend", "@um-amigo")} aria-label={t("A friend's GitHub username", "O usuário de um amigo")} className={input} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
      </div>
      <button type="submit" disabled={busy} aria-busy={busy} className="mt-6 w-full bg-lime px-5 py-3.5 text-sm text-bg transition-[background-color,transform] duration-150 ease-out hover:bg-cream active:scale-[0.97] disabled:animate-pulse sm:w-auto sm:px-10">
        {busy ? t("Comparing…", "Comparando…") : <>{t("Compare", "Comparar")} &rarr;</>}
      </button>
      {err && <p className="mt-3 text-xs text-red-400 normal-case">{err}</p>}
    </form>
  );
}
