"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { WrappedCity, WrappedData, WrappedGame, WrappedStory } from "@/lib/wrapped-shared";
import { BG, H, MUTED, PX, W, fontReady, loadAvatar, place, setLang, textEl, tr, type WLang } from "./px/core";
import { makeView, type View } from "./px/view";
import { cardsFor, renderCard, ACCENTS } from "./px/cards";
import type { Motion, StoryDef } from "./px/story";
import { playlist } from "./px/stories/index-c";
import CardPicker, { WRAPPED_HOME, download, shareLine } from "./CardPicker";
import Finale from "./Finale";
import "./px/wpx.css";

// The Wrapped: full-screen pixel stories on a 360x640 stage, paged vertically. Swipe up (or tap
// the right of the screen) for the next one, down (or the left) to go back, hold to pause.
// Nothing moves on its own. It opens only once every piece of data is in, so the list of
// stories never changes while it plays. After the stories: the card picker, then the finale.

const HOLD_MS = 220;
const SWIPE = 40;
/** The longest wait for the story extras before playing without them. */
const EXTRAS_WAIT_MS = 25_000;
const SLIDE = { duration: 380, easing: "cubic-bezier(.2,.8,.2,1)" };

type Extra = { story: WrappedStory | null; game: WrappedGame | null };

/** The story's last frame at 1080x1920 with the dev's handle and the link, for posting. */
async function storyImage(story: StoryDef, v: View, img: HTMLImageElement): Promise<Blob> {
  const keep = PX.S;
  const host = document.createElement("div");
  const T = 60;
  const cv = document.createElement("canvas");
  cv.width = W * 3;
  cv.height = H * 3;
  const g = cv.getContext("2d")!;
  let m: Motion;
  PX.S = 3;
  try {
    m = story.make({ v, img, host, now: () => T, openShare: () => {}, saveSummary: () => {} });
  } finally {
    PX.S = keep;
  }
  // Give other people's faces a moment to load.
  await new Promise((r) => setTimeout(r, 700));
  PX.S = 3;
  try {
    g.fillStyle = BG;
    g.fillRect(0, 0, cv.width, cv.height);
    m.draw(g, T);
    const foot = place(textEl(`@${v.login} · thegitcity.com/wrapped`, 8, 0, MUTED), { cx: W / 2, bottom: H - 10 });
    g.fillStyle = BG;
    g.fillRect(0, (H - 26) * 3, cv.width, 26 * 3);
    foot.real(g);
  } finally {
    PX.S = keep;
    m.dispose?.();
  }
  return new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("no image"))), "image/png"));
}

export default function WrappedPlayer({ data, city: initialCity, lang }: { data: WrappedData; city: WrappedCity; lang: WLang }) {
  // The engine reads one global language; set it before any view or story is made.
  setLang(lang);
  const [city, setCity] = useState(initialCity);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  // undefined while loading; null when the extras failed or took too long.
  const [extra, setExtra] = useState<Extra | null | undefined>(undefined);

  useEffect(() => {
    let live = true;
    Promise.all([fontReady(), loadAvatar(data.avatarUrl)]).then(([, im]) => live && setImg(im));
    return () => {
      live = false;
    };
  }, [data.avatarUrl]);

  useEffect(() => {
    let live = true;
    const give = (x: Extra | null) => live && setExtra((cur) => (cur === undefined ? x : cur));
    const timer = window.setTimeout(() => give(null), EXTRAS_WAIT_MS);
    fetch(`/api/wrapped/${data.login}/story`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: Extra | null) => give(j))
      .catch(() => give(null));
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [data.login]);

  // Opening a Wrapped puts the dev's building in the city.
  useEffect(() => {
    fetch(`/api/wrapped/${data.login}/building`, { method: "POST" })
      .then((r) => r.json())
      .then((j: { city?: WrappedCity | null }) => {
        if (j.city?.lot && !initialCity.lot) setCity((c) => ({ ...c, lot: j.city!.lot }));
      })
      .catch(() => {});
  }, [data.login, initialCity.lot]);

  const ready = !!img && extra !== undefined;
  // Stories read the data as it was when the Wrapped opened; the picker gets the latest lot.
  const v = useMemo(() => makeView(data, initialCity, extra?.story ?? null, extra?.game ?? null), [data, initialCity, extra, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const vShare = useMemo(() => makeView(data, city, extra?.story ?? null, extra?.game ?? null), [data, city, extra, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const stories = useMemo<StoryDef[]>(() => (ready ? playlist((s) => !s.when || s.when(v)) : []), [v, ready]);
  const PICK = stories.length, END = stories.length + 1;

  // Review links: ?s=<story id> opens on that story (read once, on the client).
  const [want] = useState(() => (typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("s")));
  const [picked, setI] = useState(-1);
  const i = picked >= 0 ? picked : Math.max(0, want ? stories.findIndex((s) => s.id === want) : 0);
  const [k, setK] = useState(1);
  // The story index whose share button is showing.
  const [shareAt, setShareAt] = useState(-1);
  const [busy, setBusy] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const prev = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const clock = useRef({ t0: 0, pausedAt: 0 as number, held: 0 });
  const press = useRef<{ at: number; x: number; y: number } | null>(null);
  const dir = useRef(0);

  // Fit the 360x640 stage to the screen; draw at the screen's density.
  useEffect(() => {
    const fitStage = () => setK(Math.min(window.innerWidth / W, window.innerHeight / H, window.innerWidth >= 640 ? 1.35 : 4));
    fitStage();
    window.addEventListener("resize", fitStage);
    return () => window.removeEventListener("resize", fitStage);
  }, []);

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
    if (!ready || !img || !canvas.current || !host.current || i >= PICK) return;
    const S = Math.max(2, Math.min(3, Math.round(k * (window.devicePixelRatio || 1))));
    PX.S = S;
    const cv = canvas.current;
    cv.width = W * S;
    cv.height = H * S;
    const g = cv.getContext("2d")!;
    host.current.innerHTML = "";
    clock.current = { t0: performance.now(), pausedAt: 0, held: 0 };
    const story = stories[i];
    let m: Motion | null = null;
    try {
      m = story.make({ v, img, host: host.current, now, openShare: () => setI(PICK), saveSummary });
    } catch (err) {
      console.error("wrapped story failed", story.id, err);
    }
    let raf = 0;
    let shown = false;
    const frame = () => {
      g.clearRect(0, 0, cv.width, cv.height);
      if (m) m.draw(g, now());
      if (story.share && !shown && now() >= story.share) {
        shown = true;
        setShareAt(i);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const el = host.current;
    return () => {
      cancelAnimationFrame(raf);
      m?.dispose?.();
      el.innerHTML = "";
    };
  }, [i, img, k, stories, v, now, saveSummary, PICK, ready]);

  // The vertical page turn: the last frame slides away while the new screen slides in.
  useEffect(() => {
    const d = dir.current;
    if (!d || !stage.current) return;
    dir.current = 0;
    stage.current.animate([{ transform: `translateY(${d * 100}%)` }, { transform: "translateY(0)" }], SLIDE);
    prev.current?.animate([{ transform: "translateY(0)", opacity: 1 }, { transform: `translateY(${-d * 100}%)`, opacity: 1 }], { ...SLIDE, fill: "forwards" });
  }, [i]);

  const go = useCallback(
    (n: number) => {
      const to = Math.max(0, Math.min(END, n));
      if (to === i) return;
      // Keep the frame on screen so it can slide out.
      const p = prev.current, c = canvas.current;
      if (p && c && i < PICK) {
        p.width = c.width;
        p.height = c.height;
        p.getContext("2d")!.drawImage(c, 0, 0);
      } else if (p) {
        p.getContext("2d")!.clearRect(0, 0, p.width, p.height);
      }
      dir.current = to > i ? 1 : -1;
      setI(to);
    },
    [i, END, PICK],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!ready || (e.target as HTMLElement)?.tagName === "INPUT") return;
      if (i === PICK && (e.key === "ArrowRight" || e.key === "ArrowLeft")) return; // the picker's own keys
      if (["ArrowDown", "ArrowRight", " ", "PageDown"].includes(e.key)) {
        e.preventDefault();
        go(i + 1);
      }
      if (["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key)) {
        e.preventDefault();
        go(i - 1);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [i, go, ready, PICK]);

  // Mouse wheel / trackpad: one page per gesture.
  const wheelAt = useRef(0);
  function wheel(e: React.WheelEvent) {
    if (!ready || Math.abs(e.deltaY) < 24 || performance.now() - wheelAt.current < 700) return;
    wheelAt.current = performance.now();
    go(i + (e.deltaY > 0 ? 1 : -1));
  }

  function resume() {
    const c = clock.current;
    if (c.pausedAt) {
      c.held += performance.now() - c.pausedAt;
      c.pausedAt = 0;
    }
  }
  function down(e: React.PointerEvent<HTMLDivElement>) {
    press.current = { at: performance.now(), x: e.clientX, y: e.clientY };
    clock.current.pausedAt = performance.now();
  }
  function up(e: React.PointerEvent<HTMLDivElement>) {
    const p = press.current;
    press.current = null;
    resume();
    if (!p || !ready) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (Math.abs(dy) > SWIPE && Math.abs(dy) > Math.abs(dx)) return go(i + (dy < 0 ? 1 : -1));
    if (i >= PICK || performance.now() - p.at > HOLD_MS) return;
    const rect = e.currentTarget.getBoundingClientRect();
    go(i + (e.clientX - rect.left < rect.width / 3 ? -1 : 1));
  }
  function cancel() {
    resume();
    press.current = null;
  }

  async function shareStory() {
    if (busy || !img) return;
    setBusy(true);
    try {
      const story = stories[i];
      const blob = await storyImage(story, v, img);
      const name = `git-city-wrapped-${v.login}-${story.id}.png`;
      const file = new File([blob], name, { type: "image/png" });
      const payload = { files: [file], text: `${shareLine(v)} ${WRAPPED_HOME}` };
      if (navigator.canShare?.(payload)) await navigator.share(payload).catch(() => {});
      else download(blob, name);
    } finally {
      setBusy(false);
    }
  }

  const stop = (e: React.SyntheticEvent) => e.stopPropagation();
  const story = i < PICK ? stories[i] : null;

  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-[#0d0d0f] sm:bg-[#060607]" onWheel={wheel}>
      <div style={{ width: W * k, height: H * k }} className="relative overflow-hidden">
        {/* The frame that slides out. */}
        <canvas ref={prev} className="pointer-events-none absolute left-0 top-0" style={{ width: W * k, height: H * k, transform: "translateY(-100%)" }} />
        <div ref={stage} className="absolute inset-0">
          <div
            className="wpx absolute left-0 top-0 touch-none select-none bg-[#0d0d0f]"
            style={{ width: W, height: H, transform: `scale(${k})`, transformOrigin: "0 0", cursor: "pointer" }}
            onPointerDown={down}
            onPointerUp={up}
            onPointerCancel={cancel}
            onPointerLeave={cancel}
            onContextMenu={(e) => e.preventDefault()}
          >
            <canvas ref={canvas} className="absolute inset-0" style={{ width: W, height: H, display: i < PICK ? "block" : "none" }} />
            <div ref={host} className="wpx absolute inset-0" />
            {!ready && <Loading />}
            {ready && i === PICK && img && <CardPicker v={vShare} img={img} onBack={() => go(PICK - 1)} />}
            {ready && i === END && (
              <Finale
                login={data.login}
                chapters={stories.map((s, j) => ({ s, j })).filter(({ s }) => s.chapter)}
                onJump={(j) => go(j)}
                onCards={() => go(PICK)}
              />
            )}
            {/* Where you are: one tick per story down the right edge. */}
            {ready && (
              <div className="pointer-events-none absolute flex flex-col gap-[3px]" style={{ right: 6, top: 120, height: 400, zIndex: 40 }}>
                {[...stories.map((s) => s.id), "cards", "end"].map((id, j) => (
                  <i key={id} style={{ flex: 1, width: 3, background: j === i ? "#e8dcc8" : j < i ? "#5a5a64" : "#2a2a30" }} />
                ))}
              </div>
            )}
            {story?.share && shareAt === i && (
              <button
                onPointerDown={stop}
                onPointerUp={stop}
                onClick={shareStory}
                className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap !border-[3px] !border-[#e8dcc8] !bg-[#e8dcc8] !px-3 !py-1.5 !text-[11px] !text-[#0d0d0f]"
                style={{ bottom: 12, zIndex: 41, letterSpacing: 1 }}
              >
                {busy ? "..." : tr("Share this story", "Compartilhar este story")}
              </button>
            )}
            {ready && i > 0 && i < END && (
              <button
                onPointerDown={stop}
                onPointerUp={stop}
                onClick={() => go(i + 1)}
                aria-label={tr("Next", "Próximo")}
                className="absolute !border-0 !bg-transparent !p-0 text-[16px] text-[#8c8c9c]"
                style={{ right: 14, bottom: 14, zIndex: 41 }}
              >
                &darr;
              </button>
            )}
          </div>
        </div>
      </div>
      <div className="ml-5 hidden flex-col items-center gap-3 sm:flex">
        <button onClick={() => go(i - 1)} aria-label={tr("Previous", "Anterior")} disabled={!ready || i === 0} className="flex h-11 w-11 items-center justify-center border-[3px] border-border font-pixel text-cream hover:border-cream disabled:opacity-0">
          &uarr;
        </button>
        <button onClick={() => go(i + 1)} aria-label={tr("Next", "Próximo")} disabled={!ready || i >= END} className="flex h-11 w-11 items-center justify-center border-[3px] border-border font-pixel text-cream hover:border-cream disabled:opacity-0">
          &darr;
        </button>
      </div>
      <Link href="/wrapped" className="sr-only">
        {tr("Make your own Git City Wrapped", "Faça o seu Git City Wrapped")}
      </Link>
    </main>
  );
}

/** While the year loads: the squares of a year light up one by one. */
function Loading() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-6">
      <div className="grid gap-[3px]" style={{ gridTemplateColumns: "repeat(13, 10px)" }}>
        {Array.from({ length: 91 }, (_, j) => (
          <i key={j} className="wpx-load block h-[10px] w-[10px]" style={{ animationDelay: `${(j % 13) * 0.09 + Math.floor(j / 13) * 0.03}s` }} />
        ))}
      </div>
      <p className="text-[12px] text-[#8c8c9c]" style={{ letterSpacing: 2 }}>
        {tr("Unwrapping your year...", "Abrindo seu ano...")}
      </p>
    </div>
  );
}
