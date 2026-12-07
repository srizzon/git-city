"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { setMe } from "@/lib/wrapped-me";
import { rememberMe, track } from "@/lib/wrapped-track";
import { normalizeLogin, WRAPPED_YEAR } from "@/lib/wrapped-shared";

export default function UnwrapForm({ lang = "en", where = "unwrap_form" }: { lang?: "en" | "pt"; where?: string }) {
  const t = (en: string, pt: string) => (lang === "pt" ? pt : en);
  const router = useRouter();
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const login = normalizeLogin(value);
    if (!login) {
      track("search_invalid", { where, lang });
      return setError(t("That isn't a GitHub username.", "Isso não é um usuário do GitHub."));
    }
    track("search_submitted", { where, login, lang });
    setError(null);
    setMe(login);
    rememberMe(login);
    setBusy(true);
    router.push(`/wrapped/${login}`);
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <div className="flex gap-2">
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={t("@github-username", "@usuario-do-github")}
          aria-label={t("GitHub username", "Usuário do GitHub")}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className="min-w-0 flex-1 border-[3px] border-border bg-bg-raised px-4 py-3 text-base text-cream normal-case placeholder:text-dim focus:border-cream focus:outline-none"
        />
        <button type="submit" disabled={busy} className="shrink-0 bg-lime px-4 text-sm sm:px-5 text-bg transition-colors hover:bg-cream disabled:opacity-60">
          {busy ? "…" : <>{t("Unwrap", "Abrir")}<span className="hidden sm:inline"> {WRAPPED_YEAR}</span></>}
        </button>
      </div>
      {error && <p className="text-left text-xs text-red-400 normal-case">{error}</p>}
    </form>
  );
}
