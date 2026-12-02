"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { WrappedCity, WrappedData, WrappedGame, WrappedStory } from "@/lib/wrapped-shared";
import { H, PX, W, fontReady, loadAvatar, setLang, tr, type WLang } from "./px/core";
import { makeView } from "./px/view";
import { cardsFor, renderCard, ACCENTS } from "./px/cards";
import type { Motion, StoryDef } from "./px/story";
import { ALL_STORIES } from "./px/stories/index-c";
import CardPicker, { download } from "./CardPicker";
import "./px/wpx.css";

// The Wrapped: full-screen pixel stories on a 360x640 stage, tap right for next, left for
// back, hold to pause; the last step is the card picker, where the viewer shares.

const HOLD_MS = 220;

export default function WrappedPlayer({ data, city: initialCity, lang }: { data: WrappedData; city: WrappedCity; lang: WLang }) {
  // The engine reads one global language; set it before any view or story is made.
  setLang(lang);
  const [city, setCity] = useState(initialCity);
  // Stories read the data as it was on load (a late lot must not restart them); the picker gets the latest.
  // The story extras (commits, people, the city) load after the page; the stories they add appear when they land.
  const [extra, setExtra] = useState<{ story: WrappedStory | null; game: WrappedGame | null } | null>(null);
  useEffect(() => {
    let live = true;
    fetch(`/api/wrapped/${data.login}/story`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => live && j && setExtra(j))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [data.login]);
  const v = useMemo(() => makeView(data, initialCity, extra?.story ?? null, extra?.game ?? null), [data, initialCity, extra, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const vShare = useMemo(() => makeView(data, city), [data, city, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const stories = useMemo<StoryDef[]>(() => ALL_STORIES.filter((s) => !s.when || s.when(v)), [v]);
  // The share step (card picker) comes after the last story.
  const SHARE = stories.length;
  const [i, setI] = useState(0);
  // Review links: ?s=<story id> opens that story once it exists (read on the client only).
  const want = useRef<string | null | undefined>(undefined);
  // When the extras add stories, stay on the story being watched.
  const shown = useRef<string | null>(null);
  useEffect(() => {
    if (want.current === undefined) want.current = new URLSearchParams(window.location.search).get("s");
    const target = want.current ?? shown.current;
    if (!target) return;
    const n = stories.findIndex((s) => s.id === target);
    if (n >= 0) {
      setI(n);
      want.current = null;
    }
  }, [stories]);
  useEffect(() => {
    shown.current = stories[i]?.id ?? null;
  }, [i, stories]);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [k, setK] = useState(1);
  const canvas = useRef<HTMLCanvasElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const clock = useRef({ t0: 0, pausedAt: 0 as number, held: 0 });
  const press = useRef<{ at: number; x: number } | null>(null);

  // Fit the 360x640 stage to the screen; draw at the screen's density.
  useEffect(() => {
    const fitStage = () => {
      const s = Math.min(window.innerWidth / W, window.innerHeight / H, window.innerWidth >= 640 ? 1.35 : 4);
      setK(s);
    };
    fitStage();
    window.addEventListener("resize", fitStage);
    return () => window.removeEventListener("resize", fitStage);
  }, []);

  useEffect(() => {
    let live = true;
    Promise.all([fontReady(), loadAvatar(data.avatarUrl)]).then(([, im]) => live && setImg(im));
    return () => {
      live = false;
    };
  }, [data.avatarUrl]);

  // Opening a Wrapped puts the dev's building in the city.
  useEffect(() => {
    fetch(`/api/wrapped/${data.login}/building`, { method: "POST" })
      .then((r) => r.json())
      .then((j: { city?: WrappedCity | null }) => {
        // Only fill what was missing, so the running story doesn't restart.
        if (j.city?.lot && !initialCity.lot) setCity((c) => ({ ...c, lot: j.city!.lot }));
      })
      .catch(() => {});
  }, [data.login, initialCity.lot]);

  const now = useCallback(() => {
    const c = clock.current;
    const at = c.pausedAt || performance.now();
    return (at - c.t0 - c.held) / 1000;
  }, []);

  const saveSummary = useCallback(() => {
    if (!img) return;
    const card = cardsFor(v, false).find((c) => c.id === "summary")!;
    renderCard(card, { v, img, acc: ACCENTS[0][1], map: null }, "story", 3).toBlob((b) => b && download(b, `git-city-wrapped-${v.login}.png`));
  }, [img, v]);

  // Run the current story.
  useEffect(() => {
    if (!img || !canvas.current || !host.current || i >= SHARE) return;
    const S = Math.max(2, Math.min(3, Math.round(k * (window.devicePixelRatio || 1))));
    PX.S = S;
    const cv = canvas.current;
    cv.width = W * S;
    cv.height = H * S;
    const g = cv.getContext("2d")!;
    host.current.innerHTML = "";
    clock.current = { t0: performance.now(), pausedAt: 0, held: 0 };
    let m: Motion | null = null;
    try {
      m = stories[i].make({ v, img, host: host.current, now, openShare: () => setI(SHARE), saveSummary });
    } catch (err) {
      console.error("wrapped story failed", stories[i].id, err);
    }
    let raf = 0;
    const frame = () => {
      g.clearRect(0, 0, cv.width, cv.height);
      if (m) m.draw(g, now());
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const el = host.current;
    return () => {
      cancelAnimationFrame(raf);
      m?.dispose?.();
      el.innerHTML = "";
    };
  }, [i, img, k, stories, v, now, saveSummary, SHARE]);

  const go = useCallback((n: number) => {
    setI(Math.max(0, Math.min(SHARE, n)));
  }, [SHARE]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (i >= SHARE || (e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "ArrowRight" || e.key === " ") go(i + 1);
      if (e.key === "ArrowLeft") go(i - 1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [i, go, SHARE]);

  // Hold pauses the story clock; a short tap moves (left third back, the rest forward).
  function down(e: React.PointerEvent<HTMLDivElement>) {
    press.current = { at: performance.now(), x: e.clientX };
    clock.current.pausedAt = performance.now();
  }
  function up(e: React.PointerEvent<HTMLDivElement>) {
    const p = press.current;
    press.current = null;
    const c = clock.current;
    if (c.pausedAt) {
      c.held += performance.now() - c.pausedAt;
      c.pausedAt = 0;
    }
    if (!p || performance.now() - p.at > HOLD_MS) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const last = i >= SHARE;
    if (e.clientX - rect.left < rect.width / 3) go(i - 1);
    else if (!last) go(i + 1);
  }
  function cancel() {
    const c = clock.current;
    if (c.pausedAt) {
      c.held += performance.now() - c.pausedAt;
      c.pausedAt = 0;
    }
    press.current = null;
  }

  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-[#0d0d0f] sm:bg-[#060607]">
      <button
        onClick={() => go(i - 1)}
        aria-label={tr("Previous", "Anterior")}
        disabled={i === 0}
        className="mr-5 hidden h-11 w-11 items-center justify-center border-[3px] border-border font-pixel text-cream hover:border-cream disabled:opacity-0 sm:flex"
      >
        &larr;
      </button>
      <div style={{ width: W * k, height: H * k }} className="relative overflow-hidden">
        <div
          className="wpx absolute left-0 top-0 touch-manipulation select-none bg-[#0d0d0f]"
          style={{ width: W, height: H, transform: `scale(${k})`, transformOrigin: "0 0", cursor: "pointer" }}
          onPointerDown={down}
          onPointerUp={up}
          onPointerCancel={cancel}
          onPointerLeave={cancel}
          onContextMenu={(e) => e.preventDefault()}
        >
          <canvas ref={canvas} className="absolute inset-0" style={{ width: W, height: H }} />
          <div ref={host} className="wpx absolute inset-0" />
          <div className="pointer-events-none absolute flex gap-1" style={{ top: 12, left: 12, right: 12, zIndex: 40 }}>
            {[...stories.map((s) => s.id), "share"].map((id, n) => (
              <i key={id} style={{ flex: 1, height: 3, background: n <= i ? "#e8dcc8" : "#2a2a30" }} />
            ))}
          </div>
          {!img && <p className="absolute inset-x-0 text-center text-[12px] text-[#8c8c9c]" style={{ top: 300 }}>{tr("Unwrapping...", "Abrindo...")}</p>}
          {i >= SHARE && img && <CardPicker v={vShare} img={img} onBack={() => go(SHARE - 1)} />}
        </div>
      </div>
      <div className="ml-5 hidden flex-col items-center gap-3 sm:flex">
        <button
          onClick={() => go(i + 1)}
          aria-label={tr("Next", "Próximo")}
          disabled={i >= SHARE}
          className="flex h-11 w-11 items-center justify-center border-[3px] border-border font-pixel text-cream hover:border-cream disabled:opacity-0"
        >
          &rarr;
        </button>
      </div>
      <Link href="/wrapped" className="sr-only">
        {tr("Make your own Git City Wrapped", "Faça o seu Git City Wrapped")}
      </Link>
    </main>
  );
}
