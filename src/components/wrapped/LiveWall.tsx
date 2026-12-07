"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { normalizeLogin, WRAPPED_YEAR } from "@/lib/wrapped-shared";
import { getMe, setMe } from "@/lib/wrapped-me";
import { rememberMe, track } from "@/lib/wrapped-track";
import { useWrappedLive } from "./useWrappedLive";

// The landing's FOMO section: how many devs already unwrapped, how many are in a
// Wrapped right now, and a wall of their faces where new ones pop in live.

type Lang = "en" | "pt";
interface Face {
  login: string;
  avatar: string;
}
const MAX = 60;
const avatarOf = (login: string) => `https://github.com/${login}.png?size=96`;

export default function LiveWall({ lang, total, latest }: { lang: Lang; total: number; latest: Face[] }) {
  const t = (en: string, pt: string) => (lang === "pt" ? pt : en);
  const fmt = (n: number) => n.toLocaleString(lang === "pt" ? "pt-BR" : "en-US");
  const live = useWrappedLive();
  const [faces, setFaces] = useState<Face[]>(latest.slice(0, MAX));
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const count = total;
  const router = useRouter();
  // The visitor's own login once they unwrapped theirs here; faces then go straight to a comparison.
  const [me, setMeState] = useState<string | null>(null);
  useEffect(() => setMeState(getMe()), []);
  // A face tapped before the visitor unwrapped theirs: they unwrap first, then compare with it.
  const [target, setTarget] = useState<string | null>(null);
  const hrefFor = (login: string) => (!me ? `/wrapped/${login}` : me === login ? `/wrapped/${me}` : `/wrapped/vs/${me}/${login}`);

  // A dev who just opened theirs jumps to the front of the wall. The total stays the server's:
  // the room can't tell a first open from a repeat.
  useEffect(() => {
    const login = live.just[0];
    if (!login) return;
    setFaces((fs) => [{ login, avatar: fs.find((f) => f.login === login)?.avatar ?? avatarOf(login) }, ...fs.filter((f) => f.login !== login)].slice(0, MAX));
    setFresh((s) => new Set(s).add(login));
    const id = setTimeout(() => setFresh((s) => {
      const n = new Set(s);
      n.delete(login);
      return n;
    }), 3000);
    return () => clearTimeout(id);
  }, [live.just]);

  const watching = new Set(live.now);
  const n = live.n ?? 0;
  if (!count && !n) return null;

  return (
    <section className="border-t-[3px] border-border">
      <style>{`
        @keyframes lw-pulse { 0%, 100% { opacity: 1 } 50% { opacity: .25 } }
        .lw-dot { animation: lw-pulse 1.4s steps(2, jump-none) infinite }
        @keyframes lw-pop { from { opacity: 0; transform: scale(.6) } to { opacity: 1; transform: none } }
        .lw-new { animation: lw-pop 300ms cubic-bezier(0.23,1,0.32,1) both }
        @keyframes lw-fade { from { opacity: 0 } }
        .lw-fade { animation: lw-fade 200ms cubic-bezier(0.23,1,0.32,1) both }
        @keyframes lw-in { from { opacity: 0; transform: scale(.96) } }
        .lw-dialog { animation: lw-in 200ms cubic-bezier(0.23,1,0.32,1) both }
        @media (prefers-reduced-motion: reduce) { .lw-dot, .lw-new, .lw-fade, .lw-dialog { animation: none } }
      `}</style>
      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-6 md:py-20">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] md:items-center md:gap-16">
          <div className="min-w-0">
            {n > 0 && (
              <p className="flex items-center gap-3 text-sm text-lime">
                <span className="lw-dot inline-block h-2.5 w-2.5 bg-lime" />
                {n === 1 ? t("1 dev unwrapping right now", "1 dev abrindo agora") : t(`${fmt(n)} devs unwrapping right now`, `${fmt(n)} devs abrindo agora`)}
              </p>
            )}
            {count > 0 && (
              <h2 className="mt-5 text-4xl leading-[0.95] text-cream sm:text-6xl">
                <span className="text-lime">{fmt(count)}</span> {t(`devs already unwrapped their ${WRAPPED_YEAR}`, `devs já abriram o ${WRAPPED_YEAR} deles`)}
              </h2>
            )}
            <p className="mt-6 max-w-sm text-base leading-relaxed text-warm normal-case sm:text-lg">
              {t("Tap a face to put your year next to theirs.", "Toque num rosto pra comparar seu ano com o da pessoa.")}
            </p>
          </div>
          <div className="grid grid-cols-8 gap-1 sm:grid-cols-10">
            {faces.map((f) => {
              const on = watching.has(f.login);
              const isNew = fresh.has(f.login);
              return (
                <a
                  key={f.login}
                  href={hrefFor(f.login)}
                  onClick={(e) => {
                    track("livewall_face_clicked", { other: f.login, has_me: !!me, live: on, lang });
                    if (me) return;
                    e.preventDefault();
                    setTarget(f.login);
                  }}
                  title={me && me !== f.login ? t(`Compare with @${f.login}`, `Comparar com @${f.login}`) : `@${f.login}`}
                  className={`relative block aspect-square ${isNew ? "lw-new" : ""}`}
                  style={{ outline: on || isNew ? "3px solid var(--color-lime)" : "none", outlineOffset: -3 }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f.avatar} alt="" loading="lazy" className="h-full w-full bg-bg-raised object-cover" />
                  {on && <span className="lw-dot absolute right-1 top-1 h-1.5 w-1.5 bg-lime" />}
                </a>
              );
            })}
          </div>
        </div>
      </div>
      {target && (
        <CompareDialog
          lang={lang}
          target={target}
          onClose={() => setTarget(null)}
          onSubmit={(login) => {
            track("livewall_compare_submitted", { login, other: target, lang });
            track("search_submitted", { where: "live_wall", login, lang });
            setMe(login);
            rememberMe(login);
            router.push(login === target ? `/wrapped/${login}` : `/wrapped/vs/${login}/${target}`);
          }}
        />
      )}
    </section>
  );
}

/** A face tapped before the visitor unwrapped theirs: ask for their login, or just open that dev's. */
function CompareDialog({ lang, target, onClose, onSubmit }: { lang: Lang; target: string; onClose: () => void; onSubmit: (login: string) => void }) {
  const t = (en: string, pt: string) => (lang === "pt" ? pt : en);
  const [mine, setMine] = useState("");
  const [bad, setBad] = useState(false);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    input.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  return (
    <div className="lw-fade fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-5" onClick={onClose}>
      <form
        role="dialog"
        aria-modal="true"
        aria-label={t(`Compare with @${target}`, `Comparar com @${target}`)}
        className="lw-dialog relative w-full max-w-md border-[3px] border-border bg-bg-raised p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          const login = normalizeLogin(mine);
          if (!login) {
            track("search_invalid", { where: "live_wall", lang });
            return setBad(true);
          }
          setBusy(true);
          onSubmit(login);
        }}
      >
        <button type="button" onClick={onClose} aria-label={t("Close", "Fechar")} className="absolute right-2 top-2 flex h-10 w-10 items-center justify-center text-sm text-dim transition-colors duration-150 hover:text-cream">
          X
        </button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={avatarOf(target)} alt="" className="h-16 w-16 bg-bg object-cover" />
        <h3 className="mt-5 text-2xl leading-tight text-cream">
          {t("You vs", "Você vs")} <span className="text-lime normal-case">@{target}</span>
        </h3>
        <p className="mt-3 text-sm leading-relaxed text-warm normal-case">
          {t("Your GitHub username. Works even if you never opened yours.", "Seu usuário do GitHub. Funciona mesmo se você nunca abriu o seu.")}
        </p>
        <div className="mt-5 flex gap-2">
          <input
            ref={input}
            value={mine}
            onChange={(e) => {
              setMine(e.target.value);
              setBad(false);
            }}
            placeholder={t("@your-github", "@seu-github")}
            aria-label={t("Your GitHub username", "Seu usuário do GitHub")}
            aria-invalid={bad}
            disabled={busy}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="min-w-0 flex-1 border-[3px] border-border bg-bg disabled:opacity-60 px-4 py-3 text-base text-cream normal-case placeholder:text-dim focus:border-lime focus:outline-none"
          />
          <button type="submit" disabled={busy} className="shrink-0 bg-lime px-4 text-sm text-bg transition-[background-color,transform] duration-150 ease-out hover:bg-cream active:scale-[0.97] disabled:bg-cream">
            {busy ? t("Loading…", "Carregando…") : t("Compare", "Comparar")}
          </button>
        </div>
        {busy && <p className="mt-3 text-xs text-dim normal-case">{t("Fetching both years from GitHub…", "Buscando os dois anos no GitHub…")}</p>}
        {bad && <p className="mt-2 text-xs text-red-400 normal-case">{t("That isn't a GitHub username.", "Isso não é um usuário do GitHub.")}</p>}
        <a href={`/wrapped/${target}`} className="mt-6 inline-block text-xs text-dim underline-offset-4 transition-colors duration-150 hover:text-cream hover:underline">
          {t(`Just see @${target}'s ${WRAPPED_YEAR}`, `Só ver o ${WRAPPED_YEAR} de @${target}`)}
        </a>
      </form>
    </div>
  );
}
