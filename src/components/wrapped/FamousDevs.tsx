"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { normalizeLogin } from "@/lib/wrapped-shared";
import { getMe, setMe } from "@/lib/wrapped-me";
import { rememberMe, track } from "@/lib/wrapped-track";
import { FAMOUS, FEATURED, FEATURED_PT, GROUPS, type FamousEntry, type Tab } from "@/lib/wrapped-famous-shared";
import { ACCENTS, FORMATS, renderCard, type Card } from "./px/cards";
import { playlist } from "./px/stories/index-c";
import { fontReady, loadAvatar, setLang, tr, type WLang } from "./px/core";
import { loadBayMap, type BayMap } from "./px/bay-map";
import { makeView, type View } from "./px/view";

// Famous devs' real years: pick a group, swipe through one card each, tap one to flip through
// all their cards, watch the whole year or put yours next to theirs.

const F = FORMATS.find((f) => f.id === "post")!;

interface Dev {
  e: FamousEntry;
  v: View;
  bio: string;
  shots: Shot[];
}

interface Shot {
  story: string;
  card: Card;
}

/** The share cards this dev gets: each shareable story's first, in the Wrapped's order. */
function shotsFor(v: View): Shot[] {
  // Some cards start loading avatars as they're made: browser only.
  if (typeof window === "undefined") return [];
  return playlist((st) => !!st.cards && (!st.when || st.when(v)) && (!st.shareIf || st.shareIf(v)))
    .map((st) => ({ story: st.id, card: st.cards!(v)[0] }))
    .filter((x): x is Shot => !!x.card);
}

/** After a dev's own picks, the stories whose cards look best on a tile; the title card is the last resort. */
const FALLBACK = ["streak", "language", "place", "hit", "vibe", "repos-1", "growth", "dev-card", "total"];

/** Where the dev's tile and sheet open: the first of their picks they have, skipping the stories
 * the tiles right before it already show. */
function pickAt(shots: Shot[], picks: string[], avoid: string[] = []): number {
  const order = [...picks, ...FALLBACK].filter((p) => shots.some((x) => x.story === p));
  const story = order.find((p) => !avoid.includes(p)) ?? order[0];
  return Math.max(0, shots.findIndex((x) => x.story === story));
}

function useMap(needed: boolean) {
  const [map, setMap] = useState<BayMap | null>(null);
  useEffect(() => {
    if (needed) loadBayMap().then(setMap).catch(() => {});
  }, [needed]);
  return map;
}

export default function FamousDevs({ entries, lang }: { entries: FamousEntry[]; lang: WLang }) {
  setLang(lang);
  const devs = useMemo<Dev[]>(
    () =>
      entries.filter((c) => lang === "pt" || c.famous.group !== "br").map((cached) => {
        // Who they are and which card they lead with come from the list in code, not the 6-hour cache.
        const e = { ...cached, famous: FAMOUS.find((f) => f.login === cached.famous.login) ?? cached.famous };
        const v = makeView(e.data, e.city, e.story, e.game);
        return { e, v, bio: e.famous.bio[lang], shots: shotsFor(v) };
      }),
    [entries, lang],
  );
  const map = useMap(devs.some((d) => d.v.lot));
  const groups = GROUPS.filter((g) => g.id === "all" || devs.some((d) => d.e.famous.group === g.id));
  const [group, setGroup] = useState<Tab>("all");
  const [open, setOpen] = useState<string | null>(null);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const drawnKeys = useRef(new Set<string>());
  const row = useRef<HTMLOListElement>(null);
  const shown = useMemo(() => {
    if (group !== "all") return devs.filter((d) => d.e.famous.group === group);
    const order = lang === "pt" ? FEATURED_PT : FEATURED;
    const rank = (d: Dev) => {
      const i = order.indexOf(d.e.data.login);
      return i < 0 ? order.length : i;
    };
    return [...devs].sort((a, b) => rank(a) - rank(b));
  }, [devs, group, lang]);
  // Each tile's card, chosen along the row so the same story doesn't show twice close together.
  const tileAt = useMemo(() => {
    const out: number[] = [];
    shown.forEach((d, i) => {
      // No story twice in any 8 tiles in a row (two screens on desktop).
      const from = Math.max(0, i - 7);
      const avoid = out.slice(from, i).map((at, k) => shown[from + k].shots[at]?.story ?? "");
      out.push(pickAt(d.shots, d.e.famous.cards, avoid));
    });
    return out;
  }, [shown]);
  // Colour by place in the row, so no two neighbours match; the dev card always in its own lime.
  const accentAt = (i: number) => (shown[i]?.shots[tileAt[i]]?.story === "dev-card" ? 0 : i % ACCENTS.length);
  const keyOf = (d: Dev, i: number) => `${lang}:${d.e.data.login}:${tileAt[i]}:${accentAt(i)}:${map ? 1 : 0}`;

  // One card per dev in the open group, drawn one at a time so the first ones show quickly.
  useEffect(() => {
    let live = true;
    (async () => {
      await fontReady();
      for (const [i, d] of shown.entries()) {
        const key = keyOf(d, i);
        if (!live) return;
        if (drawnKeys.current.has(key)) continue;
        const shot = d.shots[tileAt[i]];
        if (!shot) continue;
        const [img] = await Promise.all([loadAvatar(d.e.data.avatarUrl), shot.card.ready]);
        if (!live) return;
        setLang(lang);
        const src = renderCard(shot.card, { v: d.v, img, acc: ACCENTS[accentAt(i)][1], map }, "post", 2).toDataURL();
        drawnKeys.current.add(key);
        setThumbs((t) => ({ ...t, [key]: src }));
      }
    })();
    return () => {
      live = false;
    };
  }, [shown, tileAt, map, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  function pickGroup(g: Tab) {
    setGroup(g);
    row.current?.scrollTo({ left: 0 });
  }
  function scrollBy(dir: number) {
    const el = row.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  }

  const sel = devs.find((d) => d.e.data.login === open) ?? null;
  const arrow = "hidden h-11 w-11 items-center justify-center border-[3px] border-border text-cream hover:border-cream sm:flex";

  return (
    <div>
      <div className="mb-8 flex items-center justify-between gap-4">
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:px-0" style={{ scrollbarWidth: "none" }}>
          {groups.map((g) => (
            <button
              key={g.id}
              onClick={() => {
                track("famous_group_picked", { group: g.id });
                pickGroup(g.id);
              }}
              className={`shrink-0 border-[3px] px-3 py-2 text-xs transition-colors ${group === g.id ? "border-cream bg-cream text-bg" : "border-border text-muted hover:border-cream hover:text-cream"}`}
            >
              {lang === "pt" ? g.pt : g.en}
            </button>
          ))}
        </div>
        <div className="flex shrink-0 gap-2">
          <button onClick={() => scrollBy(-1)} aria-label={tr("Previous", "Anterior")} className={arrow}>
            &larr;
          </button>
          <button onClick={() => scrollBy(1)} aria-label={tr("Next", "Próximo")} className={arrow}>
            &rarr;
          </button>
        </div>
      </div>

      <ol ref={row} className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:scroll-px-0 sm:gap-6 sm:px-0" style={{ scrollbarWidth: "none" }}>
        {shown.map((d, i) => {
          const src = thumbs[keyOf(d, i)];
          return (
            <li key={d.e.data.login} className="w-[72%] shrink-0 snap-start sm:w-[calc((100%-48px)/3)] lg:w-[calc((100%-72px)/4)]">
              <button onClick={() => {
                track("famous_opened", { other: d.e.data.login.toLowerCase(), position: i, group });
                setOpen(d.e.data.login);
              }} className="group block w-full text-left">
                <div className="relative border-[3px] border-border bg-bg transition-colors group-hover:border-cream" style={{ aspectRatio: `${F.w} / ${F.h}` }}>
                  {src && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={src} alt={tr(`${d.e.famous.name}'s 2026 card`, `Card de 2026 de ${d.e.famous.name}`)} className="absolute inset-0 h-full w-full" />
                  )}
                </div>
                <div className="mt-3 flex items-start gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={d.e.data.avatarUrl} alt="" width={40} height={40} className="h-10 w-10 shrink-0 border-[3px] border-border" />
                  <div className="min-w-0">
                    <p className="truncate text-sm text-cream normal-case">{d.e.famous.name}</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted normal-case">{d.bio}</p>
                  </div>
                </div>
              </button>
            </li>
          );
        })}
      </ol>

      {sel && <DevSheet dev={sel} start={tileAt[shown.indexOf(sel)] ?? 0} accent={(((accentAt(Math.max(0, shown.indexOf(sel))) - (tileAt[shown.indexOf(sel)] ?? 0)) % ACCENTS.length) + ACCENTS.length) % ACCENTS.length} map={map} lang={lang} onClose={() => setOpen(null)} />}
    </div>
  );
}

function DevSheet({ dev, start, accent, map, lang, onClose }: { dev: Dev; start: number; accent: number; map: BayMap | null; lang: WLang; onClose: () => void }) {
  const router = useRouter();
  const { e, v } = dev;
  const cards = useMemo<Card[]>(() => dev.shots.map((x) => x.card), [dev.shots]);
  const [at, setAt] = useState(start);
  const [srcs, setSrcs] = useState<string[]>([]);
  const [you, setYou] = useState("");
  // Saved once the visitor unwrapped theirs; without it they unwrap first and compare at the end.
  const [me, setMeState] = useState<string | null>(null);
  useEffect(() => setMeState(getMe()), []);

  useEffect(() => {
    let live = true;
    Promise.all(cards.map((c) => c.ready))
      .then(() => loadAvatar(e.data.avatarUrl))
      .then((img) => {
      if (!live) return;
      setLang(lang);
      setSrcs(cards.map((c, i) => renderCard(c, { v, img, acc: ACCENTS[(accent + i) % ACCENTS.length][1], map }, "post", 2).toDataURL()));
    });
    return () => {
      live = false;
    };
  }, [cards, e, v, map, lang, accent]);

  useEffect(() => {
    function onKey(ev: KeyboardEvent) {
      if (ev.key === "Escape") onClose();
      if ((ev.target as HTMLElement)?.tagName === "INPUT") return;
      if (ev.key === "ArrowRight") setAt((a) => Math.min(cards.length - 1, a + 1));
      if (ev.key === "ArrowLeft") setAt((a) => Math.max(0, a - 1));
    }
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [cards.length, onClose]);

  function unwrapFirst(ev: React.FormEvent) {
    ev.preventDefault();
    const login = normalizeLogin(you);
    if (!login) return;
    track("famous_unwrap_first", { login, other: e.data.login.toLowerCase() });
    track("search_submitted", { where: "famous", login });
    setMe(login);
    rememberMe(login);
    router.push(`/wrapped/${login}?vs=${e.data.login}`);
  }

  const arrow = "flex h-11 w-11 shrink-0 items-center justify-center border-[3px] border-border text-cream hover:border-cream disabled:opacity-0";

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0d0d0f]" onClick={onClose}>
      <div className="mx-auto flex min-h-full max-w-md flex-col justify-center px-5 py-8" onClick={(ev) => ev.stopPropagation()}>
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={e.data.avatarUrl} alt="" width={48} height={48} className="h-12 w-12 shrink-0 border-[3px] border-border" />
            <div className="min-w-0">
              <p className="text-lg text-cream normal-case">{e.famous.name}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted normal-case">
                @{e.data.login} · {dev.bio}
              </p>
            </div>
          </div>
          <button onClick={onClose} aria-label={tr("Close", "Fechar")} className="h-9 w-9 shrink-0 border-[3px] border-border text-sm text-muted hover:border-cream hover:text-cream">
            ✕
          </button>
        </div>

        <div className="relative w-full border-[3px] border-border bg-bg" style={{ aspectRatio: `${F.w} / ${F.h}` }}>
          {srcs[at] && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={srcs[at]} alt={cards[at].name} className="absolute inset-0 h-full w-full" />
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <button onClick={() => setAt(at - 1)} disabled={at === 0} aria-label={tr("Previous card", "Card anterior")} className={arrow}>
            &larr;
          </button>
          <div className="text-center">
            <p className="text-xs text-cream">{cards[at]?.name}</p>
            <div className="mt-2 flex justify-center gap-1">
              {cards.map((c, i) => (
                <span key={c.id} style={{ width: i === at ? 10 : 6, height: 4, background: i === at ? "#e8dcc8" : "#2a2a30" }} />
              ))}
            </div>
          </div>
          <button onClick={() => setAt(at + 1)} disabled={at >= cards.length - 1} aria-label={tr("Next card", "Próximo card")} className={arrow}>
            &rarr;
          </button>
        </div>

        {me && me !== e.data.login.toLowerCase() ? (
          <Link href={`/wrapped/vs/${me}/${e.data.login}`} onClick={() => track("famous_compare_clicked", { login: me, other: e.data.login.toLowerCase() })} className="mt-6 block bg-lime py-3 text-center text-sm text-bg transition-colors hover:bg-cream">
            {tr(`Compare with ${e.famous.name}`, `Comparar com ${e.famous.name}`)}
          </Link>
        ) : !me ? (
          <form onSubmit={unwrapFirst} className="mt-6">
            <p className="mb-3 text-sm leading-relaxed text-cream normal-case">
              {tr(`To compare with ${e.famous.name}, unwrap yours first.`, `Pra comparar com ${e.famous.name}, abra o seu primeiro.`)}
            </p>
            <div className="flex gap-2">
              <input
                value={you}
                onChange={(ev) => setYou(ev.target.value)}
                placeholder={tr("@your-github", "@seu-github")}
                aria-label={tr("Your GitHub username", "Seu usuário do GitHub")}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className="min-w-0 flex-1 border-[3px] border-lime bg-bg-raised px-3 py-2.5 text-sm text-cream normal-case placeholder:text-dim focus:outline-none"
              />
              <button type="submit" className="shrink-0 bg-lime px-4 text-xs text-bg transition-colors hover:bg-cream">
                {tr("Unwrap mine", "Abrir o meu")}
              </button>
            </div>
          </form>
        ) : null}
        <Link href={`/wrapped/${e.data.login}`} className="mt-4 block text-center text-xs text-muted transition-colors hover:text-cream">
          {tr(`Watch ${e.famous.name}'s year`, `Ver o ano de ${e.famous.name}`)}
        </Link>
      </div>
    </div>
  );
}
