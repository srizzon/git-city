"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronLeft, ChevronUp, Volume2, VolumeX } from "lucide-react";
import type { WrappedCity, WrappedData, WrappedGame, WrappedStory } from "@/lib/wrapped-shared";
import { H, PX, W, fontReady, loadAvatar, setLang, tr, type WLang } from "./px/core";
import { makeView, type Proof } from "./px/view";
import { cardsFor, renderCard, ACCENTS } from "./px/cards";
import type { Motion, StoryDef } from "./px/story";
import { ALL_STORIES, playlist } from "./px/stories/index-c";
import { Music, trackFor } from "./music";
import CardPicker, { download } from "./CardPicker";
import type { Card } from "./px/cards";
import Finale from "./Finale";
import FounderNote from "./FounderNote";
import { challenge, templates } from "./px/end-cards";
import { useWrappedViewer } from "./useWrappedLive";
import "./px/wpx.css";

// The Wrapped: full-screen pixel stories on a 360x640 stage, paged vertically. Swipe up (or tap
// the right of the screen) for the next one, down (or the left) to go back, hold to pause.
// Nothing moves on its own. It opens only once every piece of data is in, so the list of
// stories never changes while it plays. After the stories: the finale, which opens your cards.

const HOLD_MS = 220;
/** Every story id in play order, so a story knows its chapter's track. */
const ORDER = ALL_STORIES.map((s) => s.id);
/** The stories whose sound follows the spotting sheet (2026-12-07); the others stay silent until redone. */
const SOUNDED = new Set(["volume-hook", "total", "visitors", "level"]);
const SWIPE = 40;
/** The longest wait for the story extras before playing without them. */
const EXTRAS_WAIT_MS = 25_000;
const SLIDE = { duration: 380, easing: "cubic-bezier(.2,.8,.2,1)" };

/** Seconds after a story settles before its "Next" button shows. */

type Extra = { story: WrappedStory | null; game: WrappedGame | null };

export default function WrappedPlayer({ data, city: initialCity, lang, proof, devs = 0 }: { data: WrappedData; city: WrappedCity; lang: WLang; proof?: Proof; devs?: number }) {
  // The engine reads one global language; set it before any view or story is made.
  setLang(lang);
  // Counts this player on the landing's "unwrapping right now".
  useWrappedViewer(data.login);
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

  const loaded = !!img && extra !== undefined;
  // The Wrapped starts on a tap, not on load: browsers only play sound after one, and the opening
  // should play with its sound.
  const [started, setStarted] = useState(false);
  const ready = loaded && started;
  // The soundtrack: made once, starts on the first tap (see music.ts).
  const music = useRef<Music | null>(null);
  // Read here, not in the effect: the header that shows it only renders on the client, once ready.
  const [soundOn, setSoundOn] = useState(() => typeof localStorage === "undefined" || localStorage.getItem("wrapped-sound") !== "off");
  useEffect(() => {
    const m = new Music();
    music.current = m;
    const away = () => m.hold(document.hidden);
    document.addEventListener("visibilitychange", away);
    return () => {
      document.removeEventListener("visibilitychange", away);
      m.dispose();
      music.current = null;
    };
  }, []);
  // Stories read the data as it was when the Wrapped opened; the picker gets the latest lot.
  const v = useMemo(() => makeView(data, initialCity, extra?.story ?? null, extra?.game ?? null, proof), [data, initialCity, extra, lang, proof]); // eslint-disable-line react-hooks/exhaustive-deps
  const vShare = useMemo(() => makeView(data, city, extra?.story ?? null, extra?.game ?? null, proof), [data, city, extra, lang, proof]); // eslint-disable-line react-hooks/exhaustive-deps
  const stories = useMemo<StoryDef[]>(() => (loaded ? playlist((s) => !s.when || s.when(v)) : []), [v, loaded]);
  // PICK: the first page after the stories, the founder's letter; END: the finale, after it.
  const PICK = stories.length, LETTER = stories.length, END = stories.length + 1;
  // Your cards, from the finale: the year's cards (Tiles leads, it's the one on show), the challenge
  // for a friend, then each story's first share card.
  const allCards = useMemo<Card[]>(() => {
    const firsts = stories.flatMap((s) => (s.share && (!s.shareIf || s.shareIf(v)) ? (s.cards?.(vShare) ?? []).slice(0, 1) : []));
    return [...templates(vShare), challenge(), ...firsts];
  }, [stories, v, vShare]);
  // The finale's picture: the lead card, drawn once the photo is in.
  const [cover, setCover] = useState<string | null>(null);
  useEffect(() => {
    if (!img || !allCards.length) return;
    let live = true;
    const card = allCards[0];
    Promise.resolve(card.ready).then(() => {
      if (live) setCover(renderCard(card, { v: vShare, img, acc: ACCENTS[0][1], map: null }, "story", 2).toDataURL("image/png"));
    });
    return () => {
      live = false;
    };
  }, [img, allCards, vShare]);

  // Review links: ?s=<story id> opens on that story (read once, on the client).
  const [want] = useState(() => (typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("s")));
  const [picked, setI] = useState(-1);
  const i = picked >= 0 ? picked : Math.max(0, want ? stories.findIndex((s) => s.id === want) : 0);
  const [k, setK] = useState(1);
  // The stage's height in stage units: 640, or taller on a phone so the page fills the screen.
  const [hs, setHs] = useState(H);
  const dy = (hs - H) / 2;
  // The story whose animation is over, so its action buttons (share, next) are showing.
  const [shareAt, setShareAt] = useState(-1);
  // The open share carousel of the current story, if any.
  const [storyCards, setStoryCards] = useState<Card[] | null>(null);
  // A touch screen says "tap", a mouse says "click".
  const [touch] = useState(() => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches);
  const canvas = useRef<HTMLCanvasElement>(null);
  const prev = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const clock = useRef({ t0: 0, pausedAt: 0 as number, held: 0 });
  const press = useRef<{ at: number; x: number; y: number } | null>(null);
  const dir = useRef(0);
  // When the current page's animation is over (seconds on its clock).
  const settleAt = useRef(0);

  // Each page plays its chapter's track, unmuffled after the stories.
  useEffect(() => {
    if (!ready) return;
    music.current?.play(trackFor(i < PICK ? stories[i].id : null, ORDER));
    if (i >= PICK) music.current?.muffle(false);
  }, [i, ready, PICK, stories]);

  // Fit the 360x640 stage to the screen; draw at the screen's density.
  useEffect(() => {
    const fitStage = () => {
      const w = window.innerWidth, h = window.innerHeight;
      // A phone taller than 9:16 gets the whole screen: full width, and the 360x640 story centred in
      // a taller stage (backgrounds bleed past it, the header and footer sit at the screen's edges).
      if (w < 640 && h / w > H / W) {
        setK(w / W);
        setHs(h / (w / W));
      } else {
        setK(Math.min(w / W, h / H, w >= 640 ? 1.35 : 4));
        setHs(H);
      }
    };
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
    cv.height = Math.round(hs * S);
    const g = cv.getContext("2d")!;
    host.current.innerHTML = "";
    clock.current = { t0: performance.now(), pausedAt: 0, held: 0 };
    const story = stories[i];
    let m: Motion | null = null;
    try {
      m = story.make({ v, img, host: host.current, now, openShare: () => setStoryCards(allCards), saveSummary, sound: (c) => music.current?.cue(c) });
    } catch (err) {
      console.error("wrapped story failed", story.id, err);
    }
    // Only the stories redone to the spotting sheet make sound yet; the rest play the music alone.
    const cues = SOUNDED.has(story.id) ? (m?.cues ?? []) : [];
    // The music opens on every story but the ones that open it themselves (a hook's reveal).
    if (!cues.some((c) => c.sfx === "open")) music.current?.muffle(false);
    let raf = 0;
    let shown = false;
    let lastCue = -0.001;
    const frame = () => {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, cv.width, cv.height);
      g.setTransform(1, 0, 0, 1, 0, Math.round(dy * S));
      const tn = now();
      if (m) m.draw(g, tn);
      // Sound cues the clock passed since the last frame; a jump (a tap finishing it) skips them.
      // The music's muffle and open still apply, so a skipped reveal doesn't leave it muffled.
      for (const c of cues) if (c.at > lastCue && c.at <= tn && (tn - lastCue < 0.3 || c.sfx === "muffle" || c.sfx === "open")) music.current?.cue(c);
      lastCue = tn;
      const settled = (m?.end ?? story.share ?? 2.5) + 0.4;
      settleAt.current = settled;
      if (!shown && now() >= settled) {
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
  }, [i, img, k, hs, dy, stories, v, now, saveSummary, PICK, ready, allCards]);

  // The vertical page turn: the last frame slides away while the new screen slides in.
  useEffect(() => {
    const d = dir.current;
    if (!d || !stage.current) return;
    dir.current = 0;
    // A story that continues the one before it starts from that frame: no page turn.
    if (d > 0 && stories[i]?.continues) return;
    stage.current.animate([{ transform: `translateY(${d * 100}%)` }, { transform: "translateY(0)" }], SLIDE);
    prev.current?.animate([{ transform: "translateY(0)", opacity: 1 }, { transform: `translateY(${-d * 100}%)`, opacity: 1 }], { ...SLIDE, fill: "forwards" });
  }, [i, stories]);

  const go = useCallback(
    (n: number) => {
      const to = Math.max(0, Math.min(END, n));
      if (to === i) return;
      // Keep the frame on screen so it can slide out.
      const p = prev.current, c = canvas.current;
      if (p && c && i < PICK && !(to === i + 1 && stories[to]?.continues)) {
        p.width = c.width;
        p.height = c.height;
        p.getContext("2d")!.drawImage(c, 0, 0);
      } else if (p) {
        p.getContext("2d")!.clearRect(0, 0, p.width, p.height);
      }
      dir.current = to > i ? 1 : -1;
      setStoryCards(null);
      setI(to);
    },
    [i, END, PICK, stories],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!loaded || (e.target as HTMLElement)?.tagName === "INPUT") return;
      music.current?.unlock();
      if (!started) {
        if (["ArrowDown", "ArrowRight", " ", "Enter", "PageDown"].includes(e.key)) begin();
        return;
      }
      if (storyCards) return; // the story's share carousel is open: its own keys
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
  }, [i, go, ready, loaded, started, PICK, storyCards]);

  // Mouse wheel / trackpad: one page per gesture.
  const wheelAt = useRef(0);
  function wheel(e: React.WheelEvent) {
    if (!ready || storyCards || Math.abs(e.deltaY) < 24 || performance.now() - wheelAt.current < 700) return;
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
    music.current?.unlock();
    press.current = { at: performance.now(), x: e.clientX, y: e.clientY };
    clock.current.pausedAt = performance.now();
  }
  function begin() {
    music.current?.unlock();
    setStarted(true);
  }
  function up(e: React.PointerEvent<HTMLDivElement>) {
    const p = press.current;
    press.current = null;
    resume();
    if (loaded && !started) return begin();
    if (!p || !ready) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (Math.abs(dy) > SWIPE && Math.abs(dy) > Math.abs(dx)) return go(i + (dy < 0 ? 1 : -1));
    if (i >= PICK || performance.now() - p.at > HOLD_MS) return;
    // A tap while the page still animates finishes it; once it has settled, a tap goes on. Taps never
    // go back: that's the ‹ button (or a swipe down).
    if (shareAt !== i) {
      const c = clock.current;
      c.t0 = performance.now() - c.held - settleAt.current * 1000;
      return;
    }
    go(i + 1);
  }
  function cancel() {
    resume();
    press.current = null;
  }

  // Share opens the story's own Instagram cards (Spotify's sheet): each story designs its own, in
  // every accent colour. A story without cards has no share button.
  function shareStory() {
    const own = stories[i]?.cards?.(vShare) ?? [];
    if (own.length) setStoryCards(own);
  }

  const stop = (e: React.SyntheticEvent) => e.stopPropagation();
  const story = i < PICK ? stories[i] : null;
  const shareable = !!story?.share && (!story.shareIf || story.shareIf(v)) && !!story.cards?.(vShare).length;

  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-[#0d0d0f] sm:bg-[#060607]" onWheel={wheel} data-page={!ready ? "start" : i < PICK ? stories[i]?.id : i === LETTER ? "letter" : "finale"}>
      <div style={{ width: W * k, height: hs * k }} className="relative overflow-hidden">
        {/* The frame that slides out. */}
        <canvas ref={prev} className="pointer-events-none absolute left-0 top-0" style={{ width: W * k, height: hs * k, transform: "translateY(-100%)" }} />
        <div ref={stage} className="absolute inset-0">
          <div
            className="wpx absolute left-0 top-0 touch-none select-none bg-[#0d0d0f]"
            style={{ width: W, height: hs, transform: `scale(${k})`, transformOrigin: "0 0", cursor: "pointer" }}
            onPointerDown={down}
            onPointerUp={up}
            onPointerCancel={cancel}
            onPointerLeave={cancel}
            onContextMenu={(e) => e.preventDefault()}
          >
            <canvas ref={canvas} className="absolute left-0 top-0" style={{ width: W, height: hs, display: i < PICK ? "block" : "none" }} />
            <div ref={host} className="wpx absolute left-0" style={{ top: dy, width: W, height: H }} />
            {!ready && <Loading start={loaded ? (touch ? tr("Tap to start", "Toque para começar") : tr("Click to start", "Clique para começar")) : null} />}
            <div className="wpx-grain pointer-events-none absolute inset-0" style={{ zIndex: 39 }} />
            {/* The share carousel and the end page are laid out on the 640 stage, centred on a tall phone. */}
            {ready && (i >= PICK || storyCards) && <div className="absolute inset-0 z-20 bg-[#0d0d0f]" />}
            <div className="absolute left-0 z-20" style={{ top: dy, width: W, height: H, pointerEvents: ready && (i >= PICK || storyCards) ? "auto" : "none" }}>
              {ready && img && storyCards && <CardPicker v={vShare} img={img} dy={dy} list={storyCards} onBack={() => setStoryCards(null)} />}
              {ready && i === LETTER && !storyCards && <FounderNote login={data.login} year={v.year} devs={devs} onNext={() => go(LETTER + 1)} />}
              {ready && i === END && !storyCards && <Finale login={data.login} year={v.year} cover={cover} onReplay={() => go(0)} onShare={allCards.length ? () => setStoryCards(allCards) : undefined} />}
            </div>
            {/* The same chrome on every page, like Spotify's. Header: back to the previous page on the left,
                the Git City mark in the middle. Footer, once the page settles: share (when the page has a card) and,
                under it, the blinking "Tap to continue" the opening taught. On desktop back is the arrow
                beside the frame (wpx.css hides the header one). */}
            {ready && !storyCards && (
              <div className="wpx-head">
                {i > 0 && (
                  <button onPointerDown={stop} onPointerUp={stop} onClick={() => go(i - 1)} aria-label={tr("Previous", "Anterior")} className="wpx-head-back">
                    <ChevronLeft size={16} aria-hidden />
                  </button>
                )}
                <button onPointerDown={stop} onPointerUp={stop} onClick={() => music.current && setSoundOn(music.current.toggle())} aria-label={soundOn ? tr("Sound off", "Desligar som") : tr("Sound on", "Ligar som")} className="wpx-head-sound">
                  {soundOn ? <Volume2 size={16} aria-hidden /> : <VolumeX size={16} aria-hidden />}
                </button>
                <span className="wpx-head-mark">
                  <b className="text-[#e8dcc8]">Git</b> <b className="text-[#c8e64a]">City</b>
                </span>
              </div>
            )}
            {ready && i < PICK && !storyCards && (
              <div className="wpx-foot">
                {shareable && shareAt === i && (
                  <div key={`s${i}`} className="wpx-foot-share">
                    <button onPointerDown={stop} onPointerUp={stop} onClick={shareStory}>
                      {tr("Share", "Compartilhar")}
                    </button>
                  </div>
                )}
                {shareAt === i && (
                  <p key={`t${i}`} className="wpx-foot-tap">
                    {touch ? tr("Tap to continue", "Toque para continuar") : tr("Click to continue", "Clique para continuar")}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="ml-5 hidden flex-col items-center gap-3 sm:flex">
        <button onClick={() => go(i - 1)} aria-label={tr("Previous", "Anterior")} disabled={!ready || i === 0} className="flex h-11 w-11 items-center justify-center border-[3px] border-[#3a3a44] text-cream hover:border-cream disabled:opacity-0">
          <ChevronUp size={16} aria-hidden />
        </button>
        <button onClick={() => go(i + 1)} aria-label={tr("Next", "Próximo")} disabled={!ready || i >= END} className={`flex h-11 w-11 items-center justify-center border-[3px] text-cream hover:border-cream disabled:opacity-0 ${ready && shareAt === i ? "border-cream" : "border-[#3a3a44]"}`}>
          <ChevronDown size={16} aria-hidden />
        </button>
      </div>
      <Link href="/wrapped" className="sr-only">
        {tr("Make your own Git City Wrapped", "Faça o seu Git City Wrapped")}
      </Link>
    </main>
  );
}

/** While the year loads: the squares of a year light up one by one. Once it's in, the same screen
 * asks for the tap that starts it (and its sound). */
function Loading({ start }: { start: string | null }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-6">
      {/* The Git City mark, as on the app icon: GIT in cream over CITY in lime. */}
      <div className="mb-4 flex flex-col items-center gap-2 font-bold leading-none" style={{ fontSize: 24, letterSpacing: 6, paddingLeft: 6 }}>
        <span className="text-[#e8dcc8]">Git</span>
        <span className="text-[#c8e64a]">City</span>
      </div>
      <div className="grid gap-[3px]" style={{ gridTemplateColumns: "repeat(13, 10px)" }}>
        {Array.from({ length: 91 }, (_, j) => (
          <i key={j} className="wpx-load block h-[10px] w-[10px]" style={{ animationDelay: `${(j % 13) * 0.09 + Math.floor(j / 13) * 0.03}s` }} />
        ))}
      </div>
      {start ? (
        <p className="text-[12px] text-[#c8e64a]" style={{ letterSpacing: 2, animation: "wpx-blink 1.2s steps(1) infinite" }}>
          {start}
        </p>
      ) : (
        <p className="text-[12px] text-[#8c8c9c]" style={{ letterSpacing: 2 }}>
          {tr("Unwrapping your year...", "Abrindo seu ano...")}
        </p>
      )}
    </div>
  );
}
