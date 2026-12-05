"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { WrappedCity, WrappedData } from "@/lib/wrapped-shared";
import { H, PX, W, fontReady, loadAvatar, setLang, tr, type WLang } from "./px/core";
import { makeView } from "./px/view";
import type { Motion, StoryDef } from "./px/story";
import { STORIES_A } from "./px/stories/index-a";
import { STORIES_B } from "./px/stories/index-b";
import "./px/wpx.css";

// The landing's phone: real devs' Wrapped stories playing on their own, one dev after another.
// Only the stories that play without input (no quiz, no slider).

const PLAY: Record<string, number> = { opening: 5.5, total: 7, "best-month": 6.5, repos: 9, weekday: 9 };

export interface Example {
  data: WrappedData;
  city: WrappedCity;
  /** Who they are, under the phone. */
  name?: string;
  bio?: string;
}

export default function LiveStory({ examples, lang, width: maxWidth = 324 }: { examples: Example[]; lang: WLang; width?: number }) {
  setLang(lang);
  // Shrinks to the column on small screens.
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(maxWidth);
  useEffect(() => {
    const el = box.current?.parentElement;
    if (!el) return;
    const fitBox = () => setWidth(Math.min(maxWidth, el.clientWidth));
    fitBox();
    const ro = new ResizeObserver(fitBox);
    ro.observe(el);
    return () => ro.disconnect();
  }, [maxWidth]);
  const k = width / W;
  const [dev, setDev] = useState(0);
  const [step, setStep] = useState(0);
  const [loaded, setLoaded] = useState<{ url: string; img: HTMLImageElement } | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const ex = examples[dev];
  const v = useMemo(() => makeView(ex.data, ex.city), [ex, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  // The avatar of the dev on screen, or nothing while the next one loads.
  const img = loaded?.url === ex.data.avatarUrl ? loaded.img : null;
  const stories = useMemo<StoryDef[]>(
    () => [...STORIES_A, ...STORIES_B].filter((s) => s.id in PLAY && (!s.when || s.when(v))),
    [v],
  );

  useEffect(() => {
    let live = true;
    const url = ex.data.avatarUrl;
    Promise.all([fontReady(), loadAvatar(url)]).then(([, im]) => live && setLoaded({ url, img: im }));
    return () => {
      live = false;
    };
  }, [ex.data.avatarUrl]);

  useEffect(() => {
    if (!img || !canvas.current || !host.current) return;
    const story = stories[step];
    if (!story) return;
    const S = Math.max(2, Math.min(3, Math.round(k * (window.devicePixelRatio || 1))));
    PX.S = S;
    const cv = canvas.current;
    cv.width = W * S;
    cv.height = H * S;
    const g = cv.getContext("2d")!;
    host.current.innerHTML = "";
    const t0 = performance.now();
    const now = () => (performance.now() - t0) / 1000;
    let m: Motion | null = null;
    try {
      m = story.make({ v, img, host: host.current, now, openShare: () => {}, saveSummary: () => {}, sound: () => {} });
    } catch (err) {
      console.error("wrapped live story failed", story.id, err);
    }
    let raf = 0;
    const frame = () => {
      g.clearRect(0, 0, cv.width, cv.height);
      m?.draw(g, now());
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const next = window.setTimeout(() => {
      if (step + 1 < stories.length) setStep(step + 1);
      else {
        setStep(0);
        setDev((d) => (d + 1) % examples.length);
      }
    }, (PLAY[story.id] ?? 7) * 1000);
    const el = host.current;
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(next);
      m?.dispose?.();
      el.innerHTML = "";
    };
  }, [img, step, stories, v, k, examples.length]);

  return (
    <div ref={box} className="mx-auto" style={{ width }}>
      <Link href={`/wrapped/${ex.data.login}`} aria-label={tr(`Watch @${ex.data.login}'s ${ex.data.year}`, `Ver o ${ex.data.year} de @${ex.data.login}`)} className="block border-[3px] border-border bg-[#0d0d0f] transition-colors hover:border-cream">
        <div className="relative overflow-hidden" style={{ width: width - 6, height: (H * (width - 6)) / W }}>
          <div className="absolute left-0 top-0" style={{ width: W, height: H, transform: `scale(${(width - 6) / W})`, transformOrigin: "0 0" }}>
            <canvas ref={canvas} className="absolute inset-0" style={{ width: W, height: H }} />
            {/* Controls stay hidden: this phone only plays. */}
            <div ref={host} className="wpx absolute inset-0 hidden" />
            <div className="absolute flex gap-1" style={{ top: 12, left: 12, right: 12 }}>
              {stories.map((s, n) => (
                <i key={s.id} style={{ flex: 1, height: 3, background: n <= step ? "#e8dcc8" : "#2a2a30" }} />
              ))}
            </div>
          </div>
        </div>
      </Link>
      <div className="mt-3 flex items-start justify-between gap-3 text-xs">
        <div className="min-w-0">
          <p className="truncate text-cream normal-case">{ex.name ?? `@${ex.data.login}`}</p>
          {ex.bio && <p className="mt-1 truncate text-muted normal-case">{ex.bio}</p>}
        </div>
        <Link href={`/wrapped/${ex.data.login}`} className="shrink-0 text-muted hover:text-cream">
          {tr("Watch it all", "Ver tudo")} &rarr;
        </Link>
      </div>
    </div>
  );
}
