"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { setMe } from "@/lib/wrapped-me";
import { rememberMe, track } from "@/lib/wrapped-track";
import { normalizeLogin, WRAPPED_YEAR } from "@/lib/wrapped-shared";
import { HERO_RIVAL, type HeroRow } from "@/lib/wrapped-famous-shared";

// The landing hero: famous devs ranked by their real contributions this year, and an empty
// row on top where the visitor types their username to find their own place.

type Lang = "en" | "pt";
const SHOWN = 7;

export function YouRow({ lang }: { lang: Lang }) {
  const t = (en: string, pt: string) => (lang === "pt" ? pt : en);
  const router = useRouter();
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const login = normalizeLogin(value);
          if (!login) {
            track("search_invalid", { where: "hero", lang });
            return setError(true);
          }
          track("search_submitted", { where: "hero", login, lang });
          setMe(login);
          rememberMe(login);
          setBusy(true);
          router.push(`/wrapped/${login}`);
        }}
        className="flex items-center gap-3 border-[3px] border-lime bg-bg-raised p-2 pl-4"
      >
        <span className="w-6 shrink-0 text-lg text-lime">?</span>
        <input
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError(false);
          }}
          placeholder={t("@your-github", "@seu-github")}
          aria-label={t("GitHub username", "Usuário do GitHub")}
          aria-invalid={error}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent py-2 text-base text-cream normal-case placeholder:text-dim focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy}
          className="shrink-0 bg-lime px-4 py-2.5 text-sm text-bg transition-[background-color,transform] duration-150 ease-out hover:bg-cream active:scale-[0.97] disabled:opacity-60"
        >
          {busy ? (
            "…"
          ) : (
            <>
              <span className="sm:hidden">{t("Go", "Ver")}</span>
              <span className="hidden sm:inline">{t("Where do I land?", "Onde eu fico?")}</span>
            </>
          )}
        </button>
      </form>
      {error && <p className="mt-2 text-xs text-red-400 normal-case">{t("That isn't a GitHub username.", "Isso não é um usuário do GitHub.")}</p>}
    </div>
  );
}

export default function HeroBoard({ lang, rows }: { lang: Lang; rows: HeroRow[] }) {
  const t = (en: string, pt: string) => (lang === "pt" ? pt : en);
  const fmt = (n: number) => n.toLocaleString(lang === "pt" ? "pt-BR" : "en-US");
  const top = rows.slice(0, SHOWN);
  const max = top[0]?.n ?? 1;
  const rival = rows.find((r) => r.login.toLowerCase() === HERO_RIVAL[lang]) ?? rows[Math.floor(rows.length / 2)];

  return (
    <div className="mx-auto grid max-w-6xl grid-cols-1 gap-12 px-5 pt-12 pb-16 sm:px-6 md:grid-cols-[minmax(0,1fr)_minmax(0,520px)] md:items-start md:pt-20 md:pb-24">
      <style>{`
        @keyframes hb-in { from { opacity: 0; transform: translateY(8px) } to { opacity: 1; transform: none } }
        @keyframes hb-bar { from { transform: scaleX(0) } to { transform: scaleX(1) } }
        .hb-row { animation: hb-in 260ms cubic-bezier(0.23,1,0.32,1) both }
        .hb-bar { transform-origin: left; animation: hb-bar 600ms cubic-bezier(0.23,1,0.32,1) both }
        @media (prefers-reduced-motion: reduce) { .hb-row, .hb-bar { animation: none } }
      `}</style>
      <div className="min-w-0 md:self-center">
        <p className="text-sm text-lime">Git City Wrapped {WRAPPED_YEAR}</p>
        <h1 className="mt-5 -ml-[0.07em] lg:-ml-[0.085em] text-[34px] leading-[0.95] text-cream sm:text-5xl lg:text-6xl">
          {rival ? (
            <>
              {t("Did you code more than ", "Você codou mais que ")}
              <span className="text-lime">{rival.name}</span>?
            </>
          ) : (
            t(`Your ${WRAPPED_YEAR} in code`, `Seu ${WRAPPED_YEAR} em código`)
          )}
        </h1>
        <p className="mt-6 max-w-sm text-base leading-relaxed text-warm normal-case sm:text-lg">
          {t("Your year on GitHub, told in stories you can share.", "Seu ano no GitHub contado em stories pra você compartilhar.")}
        </p>
      </div>
      <div className="min-w-0 space-y-2">
        <YouRow lang={lang} />
        {top.map((r, i) => (
          <a
            key={r.login}
            href={`/wrapped/${r.login}`}
            className="hb-row flex items-center gap-3 border-[3px] border-border bg-bg p-2 pl-4 transition-colors duration-150 hover:border-border-light"
            style={{ animationDelay: `${80 + i * 45}ms` }}
          >
            <span className="w-6 shrink-0 text-lg text-muted">{i + 1}</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={r.avatar} alt="" width={36} height={36} className="h-9 w-9 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3">
                <p className={`truncate text-sm ${r.login === rival?.login ? "text-lime" : "text-cream"}`}>{r.name}</p>
                <p className={`shrink-0 text-sm tabular-nums ${r.login === rival?.login ? "text-lime" : "text-cream"}`}>{fmt(r.n)}</p>
              </div>
              <div className="mt-1.5 h-1.5 bg-bg-raised">
                <div className="hb-bar h-full bg-lime" style={{ width: `${(r.n / max) * 100}%`, animationDelay: `${200 + i * 45}ms` }} />
              </div>
              <p className="mt-1.5 truncate text-xs text-muted normal-case">{r.bio}</p>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
