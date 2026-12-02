"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MONTHS,
  WEEKDAYS,
  WRAPPED_ACCENTS,
  WRAPPED_STYLES,
  compact,
  normalizeLogin,
  shareText,
  type WrappedAccent,
  type WrappedData,
  type WrappedFormat,
  type WrappedStyle,
} from "@/lib/wrapped-shared";
import ShareSheet from "./ShareSheet";

const SLIDE_MS = 6000;

// Accent per slide, in order. Dark surfaces, one colour each (Git City look).
const SLIDE_ACCENTS = ["#c8e64a", "#c8e64a", "#5ec8f0", "#f27ab8", "#f59a3c", "#5ec8f0", "#e8dcc8", "#c8e64a", "#c8e64a"];

function fade(delay = 0): CSSProperties {
  return { animation: `fade-in 450ms ease-out ${delay}ms both` };
}

function Kicker({ children, color }: { children: ReactNode; color: string }) {
  return (
    <p className="text-xs tracking-widest sm:text-sm" style={{ color, ...fade() }}>
      {children}
    </p>
  );
}

function Big({ children, color, delay = 250, size = "text-7xl sm:text-8xl" }: { children: ReactNode; color: string; delay?: number; size?: string }) {
  return (
    <p className={`${size} leading-none`} style={{ color, ...fade(delay) }}>
      {children}
    </p>
  );
}

function Line({ children, delay = 500, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <p className={`text-xl leading-snug text-cream normal-case sm:text-2xl ${className}`} style={fade(delay)}>
      {children}
    </p>
  );
}

function fmtDate(iso: string) {
  const d = new Date(`${iso}T00:00:00Z`);
  return `${MONTHS[d.getUTCMonth()].slice(0, 3)} ${d.getUTCDate()}`;
}

// ─── Slides ───────────────────────────────────────────────────

function IntroSlide({ data, color }: { data: WrappedData; color: string }) {
  return (
    <div className="flex h-full flex-col justify-between">
      <div>
        <Big color={color} size="text-[8.5rem] sm:text-[10rem]" delay={0}>{String(data.year).slice(0, 2)}</Big>
        <Big color={color} size="text-[8.5rem] sm:text-[10rem]" delay={150}>{String(data.year).slice(2)}</Big>
      </div>
      <div className="flex items-end justify-between gap-4">
        <Line delay={400}>Your year in code is ready.</Line>
        <span className="shrink-0 text-xs text-muted" style={fade(700)}>Tap &rarr;</span>
      </div>
    </div>
  );
}

function HelloSlide({ data, color }: { data: WrappedData; color: string }) {
  const quiet = data.contributions < 50;
  return (
    <div className="flex h-full flex-col justify-between">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={data.avatarUrl}
        alt=""
        width={112}
        height={112}
        className="h-28 w-28 border-[3px]"
        style={{ borderColor: color, ...fade() }}
      />
      <div className="space-y-5">
        <Big color={color} size="text-6xl sm:text-7xl" delay={200}>
          Hey,<br />{data.firstName}.
        </Big>
        <Line delay={450}>
          {quiet ? "A quiet year on GitHub. Let's look anyway." : "You pushed a lot of code this year. Let's rewind it."}
        </Line>
      </div>
      <p className="text-xs text-muted" style={fade(600)}>@{data.login} · {data.year}</p>
    </div>
  );
}

function ContribSlide({ data, color }: { data: WrappedData; color: string }) {
  const max = Math.max(1, ...data.months);
  return (
    <div className="flex h-full flex-col justify-between">
      <Kicker color={color}>Contributions</Kicker>
      <div className="space-y-5">
        <Line delay={100}>This year you made</Line>
        <Big color={color} size={data.contributions >= 10000 ? "text-6xl sm:text-7xl" : "text-7xl sm:text-8xl"}>
          {data.contributions.toLocaleString("en-US")}
        </Big>
        <Line delay={450}>
          contributions.
          {data.topPercent != null && <> That&apos;s the top {data.topPercent}% of Git City.</>}
        </Line>
      </div>
      <div className="flex h-24 items-end gap-1.5" style={fade(650)}>
        {data.months.map((m, i) => (
          <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
            <div style={{ height: `${Math.max(4, (m / max) * 80)}px`, backgroundColor: color, opacity: m ? 1 : 0.2, width: "100%" }} />
            <span className="text-[10px] text-dim">{MONTHS[i][0]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function StreakSlide({ data, color }: { data: WrappedData; color: string }) {
  const blocks = 10;
  const filled = Math.min(blocks, Math.max(1, Math.round((Math.min(data.longestStreak, 100) / 100) * blocks)));
  return (
    <div className="flex h-full flex-col justify-between">
      <Kicker color={color}>Longest streak</Kicker>
      <div className="space-y-5">
        <Line delay={100}>{data.longestStreak > 1 ? "You didn't miss a day for" : "Your longest run was"}</Line>
        <Big color={color}>{data.longestStreak}</Big>
        <Line delay={450}>{data.longestStreak === 1 ? "day." : "days straight."}</Line>
        <div className="flex gap-1.5" style={fade(600)}>
          {Array.from({ length: blocks }, (_, i) => (
            <div key={i} className="h-5 flex-1" style={{ backgroundColor: color, opacity: i < filled ? 1 : 0.18 }} />
          ))}
        </div>
      </div>
      <p className="text-xs text-muted" style={fade(750)}>
        {data.streakStart && data.streakEnd ? `${fmtDate(data.streakStart)} → ${fmtDate(data.streakEnd)} · ` : ""}
        {data.activeDays} active days
      </p>
    </div>
  );
}

function MonthSlide({ data, color }: { data: WrappedData; color: string }) {
  return (
    <div className="flex h-full flex-col justify-between">
      <Kicker color={color}>Best month</Kicker>
      <div className="space-y-5">
        <Line delay={100}>You peaked in</Line>
        <Big color={color} size="text-6xl sm:text-7xl">{MONTHS[data.bestMonth]}</Big>
        <Line delay={450}>{data.months[data.bestMonth].toLocaleString("en-US")} contributions in one month.</Line>
      </div>
      <div className="grid grid-cols-12 gap-1.5" style={fade(600)}>
        {data.months.map((_, i) => (
          <div key={i} className="flex flex-col items-center gap-1.5">
            <div className="aspect-square w-full" style={{ backgroundColor: color, opacity: i === data.bestMonth ? 1 : 0.18 }} />
            <span className="text-[10px] text-dim">{MONTHS[i][0]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function DaySlide({ data, color }: { data: WrappedData; color: string }) {
  return (
    <div className="flex h-full flex-col justify-between">
      <Kicker color={color}>Best day</Kicker>
      <div className="space-y-1">
        {[1, 2, 3, 4, 5, 6, 0].map((d, i) => (
          <p
            key={d}
            className="text-4xl leading-tight sm:text-5xl"
            style={{ color: d === data.bestWeekday ? color : "var(--color-border-light)", ...fade(100 + i * 70) }}
          >
            {WEEKDAYS[d]}
          </p>
        ))}
      </div>
      <Line delay={700}>
        {WEEKDAYS[data.bestWeekday]}s are when you ship.
        {data.bestDay && <> Your biggest day: {data.bestDay.count} on {fmtDate(data.bestDay.date)}.</>}
      </Line>
    </div>
  );
}

function StarsSlide({ data, color }: { data: WrappedData; color: string }) {
  return (
    <div className="flex h-full flex-col justify-between">
      <Kicker color={color}>Stars · all time</Kicker>
      <div className="space-y-5">
        <Line delay={100}>Your repos have collected</Line>
        <Big color={color}>{compact(data.stars)}</Big>
        <Line delay={450}>{data.stars === 1 ? "star." : "stars."}</Line>
      </div>
      <p className="text-xs text-muted" style={fade(650)}>
        {data.topRepo ? `Most starred: ${data.topRepo.name} · ${compact(data.topRepo.stars)}` : "Your first star is one repo away."}
      </p>
    </div>
  );
}

function LanguagesSlide({ data, color }: { data: WrappedData; color: string }) {
  const langs = data.languages.length ? data.languages : [{ name: "—", pct: 100 }];
  return (
    <div className="flex h-full flex-col justify-between">
      <Kicker color={color}>Top languages</Kicker>
      <div className="space-y-5">
        {langs.map((l, i) => (
          <div key={l.name} className="space-y-2" style={fade(150 + i * 120)}>
            <div className="flex items-baseline justify-between gap-3">
              <span className={i === 0 ? "text-4xl sm:text-5xl" : "text-2xl"} style={{ color: i === 0 ? color : "var(--color-cream)" }}>
                {l.name}
              </span>
              <span className="text-sm text-muted">{l.pct}%</span>
            </div>
            <div className="h-3 bg-bg-card">
              <div className="h-full" style={{ width: `${l.pct}%`, backgroundColor: color, opacity: i === 0 ? 1 : 0.5 }} />
            </div>
          </div>
        ))}
      </div>
      <Line delay={800}>Weighted by your commits this year.</Line>
    </div>
  );
}

function Tower({ color, rows }: { color: string; rows: number }) {
  return (
    <div className="flex w-fit flex-col items-center">
      <div className="h-4 w-2.5" style={{ backgroundColor: color }} />
      <div className="flex flex-col gap-1.5 border-x-[3px] border-t-[6px] bg-bg-card p-2.5" style={{ borderColor: color }}>
        {Array.from({ length: rows }, (_, r) => (
          <div key={r} className="flex gap-1.5">
            {[0, 1, 2].map((c) => (
              <div key={c} className="h-3.5 w-3.5" style={{ backgroundColor: color, opacity: (r * 5 + c * 3) % 7 > 1 ? 1 : 0.15 }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function BuildingSlide({ data, color, built }: { data: WrappedData; color: string; built: boolean | null }) {
  const c = data.contributions;
  const rows = c >= 10000 ? 9 : c >= 5000 ? 8 : c >= 2000 ? 7 : c >= 800 ? 6 : c >= 300 ? 5 : c >= 100 ? 4 : 3;
  return (
    <div className="flex h-full flex-col justify-between">
      <Kicker color={color}>Building class</Kicker>
      <div className="space-y-5">
        <div style={fade(0)}>
          <Tower color={color} rows={rows} />
        </div>
        <Line delay={200}>A year like yours builds a</Line>
        <Big color={color} size={data.title.name.length > 10 ? "text-4xl sm:text-5xl" : "text-5xl sm:text-6xl"} delay={350}>
          {data.title.name}
        </Big>
      </div>
      <div className="space-y-4" style={fade(600)}>
        <Line delay={600}>
          {built === false ? "Every GitHub dev gets a building in Git City." : "It's standing in Git City now, with your name on it."}
        </Line>
        <Link
          href={`/?user=${data.login}`}
          onClick={(e) => e.stopPropagation()}
          className="inline-block border-[3px] px-4 py-2 text-sm transition-colors hover:bg-bg-card"
          style={{ borderColor: color, color }}
        >
          See it in the city &rarr;
        </Link>
      </div>
    </div>
  );
}

// ─── Card picker (last slide) ─────────────────────────────────

const STYLE_NAMES: Record<WrappedStyle, string> = { bento: "Bento", poster: "Poster", headline: "Headline" };

function cardUrl(login: string, style: WrappedStyle, accent: WrappedAccent, format: WrappedFormat, download = false) {
  const q = new URLSearchParams({ style, accent, format });
  if (download) q.set("download", "1");
  return `/api/wrapped/${login}/card?${q.toString()}`;
}

function CardSlide({ data, onReplay }: { data: WrappedData; onReplay: () => void }) {
  const router = useRouter();
  const [style, setStyle] = useState<WrappedStyle>("bento");
  const [accent, setAccent] = useState<WrappedAccent>("lime");
  const [format, setFormat] = useState<WrappedFormat>("card");
  const [loaded, setLoaded] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [friend, setFriend] = useState("");
  const src = cardUrl(data.login, style, accent, format);

  // The current card as a file, ready before the tap: iOS drops the share
  // gesture if we fetch inside the click.
  const fileRef = useRef<File | null>(null);
  useEffect(() => {
    let live = true;
    fileRef.current = null;
    fetch(src)
      .then((r) => r.blob())
      .then((b) => {
        if (live) fileRef.current = new File([b], `gitcity-wrapped-${data.login}.png`, { type: "image/png" });
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [src, data.login]);

  // Warm the other styles so switching is instant.
  useEffect(() => {
    for (const s of WRAPPED_STYLES) {
      const img = new Image();
      img.src = cardUrl(data.login, s, accent, format);
    }
  }, [data.login, accent, format]);

  async function share() {
    const pageUrl = `${window.location.origin}/wrapped/${data.login}`;
    const text = shareText(data);
    const file = fileRef.current;
    try {
      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: `${text} ${pageUrl}` });
        return;
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
    }
    setSheet(true);
  }

  function vs(e: React.FormEvent) {
    e.preventDefault();
    const other = normalizeLogin(friend);
    if (other && other !== data.login) router.push(`/wrapped/vs/${data.login}/${other}`);
  }

  return (
    <div className="flex h-full flex-col gap-4" onClick={(e) => e.stopPropagation()}>
      <div className="flex items-center justify-between text-xs text-muted">
        <span>Your card</span>
        <div className="flex border-[3px] border-border">
          {(["card", "story"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFormat(f)}
              className={`px-2.5 py-1 transition-colors ${format === f ? "bg-cream text-bg" : "hover:text-cream"}`}
            >
              {f === "card" ? "Post" : "Story"}
            </button>
          ))}
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={src}
          src={src}
          alt={`@${data.login}'s ${data.year} Git City Wrapped card`}
          onLoad={() => setLoaded(src)}
          className="max-h-full max-w-full border-[3px] border-border object-contain transition-opacity duration-200"
          style={{ opacity: loaded === src ? 1 : 0.35 }}
        />
      </div>

      <div className="flex justify-center gap-1.5">
        {WRAPPED_STYLES.map((s) => (
          <button
            key={s}
            onClick={() => setStyle(s)}
            className={`border-[3px] px-3 py-1.5 text-xs transition-colors ${style === s ? "border-cream text-cream" : "border-border text-muted hover:text-cream"}`}
          >
            {STYLE_NAMES[s]}
          </button>
        ))}
      </div>
      <div className="flex justify-center gap-3">
        {(Object.keys(WRAPPED_ACCENTS) as WrappedAccent[]).map((a) => (
          <button
            key={a}
            onClick={() => setAccent(a)}
            aria-label={`${WRAPPED_ACCENTS[a].name} colour`}
            className="h-7 w-7 border-[3px] transition-colors"
            style={{ backgroundColor: WRAPPED_ACCENTS[a].main, borderColor: accent === a ? "var(--color-cream)" : "var(--color-bg)", outline: accent === a ? "3px solid var(--color-bg)" : undefined, outlineOffset: -6 }}
          />
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button onClick={share} className="bg-lime py-3 text-sm text-bg transition-colors hover:bg-cream">
          Share
        </button>
        <a
          href={cardUrl(data.login, style, accent, format, true)}
          download
          className="border-[3px] border-border py-2.5 text-center text-sm text-cream transition-colors hover:border-cream"
        >
          Save image
        </a>
      </div>

      <form onSubmit={vs} className="flex gap-2">
        <input
          value={friend}
          onChange={(e) => setFriend(e.target.value)}
          placeholder="@a-friend"
          aria-label="Compare with a friend's GitHub username"
          className="min-w-0 flex-1 border-[3px] border-border bg-bg-raised px-3 py-2 text-sm text-cream normal-case placeholder:text-dim focus:border-cream focus:outline-none"
        />
        <button type="submit" className="border-[3px] border-lime px-3 text-xs text-lime transition-colors hover:bg-lime hover:text-bg">
          Vs &rarr;
        </button>
      </form>

      <div className="flex justify-between text-xs text-muted">
        <button onClick={onReplay} className="hover:text-cream">&#8634; Replay</button>
        <Link href="/wrapped" className="hover:text-cream">Unwrap another &rarr;</Link>
      </div>

      {sheet && <ShareSheet data={data} style={style} accent={accent} onClose={() => setSheet(false)} />}
    </div>
  );
}

// ─── Story shell ──────────────────────────────────────────────

export default function WrappedStory({ data }: { data: WrappedData }) {
  const [i, setI] = useState(0);
  const [built, setBuilt] = useState<boolean | null>(null);
  const [paused, setPaused] = useState(false);
  const started = useRef(0);
  const [progress, setProgress] = useState(0);

  const slides = [
    (c: string) => <IntroSlide data={data} color={c} />,
    (c: string) => <HelloSlide data={data} color={c} />,
    (c: string) => <ContribSlide data={data} color={c} />,
    (c: string) => <StreakSlide data={data} color={c} />,
    (c: string) => <MonthSlide data={data} color={c} />,
    (c: string) => <DaySlide data={data} color={c} />,
    (c: string) => <StarsSlide data={data} color={c} />,
    (c: string) => <LanguagesSlide data={data} color={c} />,
    (c: string) => <BuildingSlide data={data} color={c} built={built} />,
  ];
  const last = slides.length; // the card picker
  const total = slides.length + 1;

  // Put the building in the city once the page is open in a browser.
  useEffect(() => {
    fetch(`/api/wrapped/${data.login}/building`, { method: "POST" })
      .then((r) => r.json())
      .then((j: { ok?: boolean }) => setBuilt(!!j.ok))
      .catch(() => setBuilt(false));
  }, [data.login]);

  const go = useCallback((n: number) => {
    setI((cur) => Math.max(0, Math.min(total - 1, typeof n === "number" ? n : cur)));
    started.current = Date.now();
    setProgress(0);
  }, [total]);

  useEffect(() => {
    if (i >= last || paused) return;
    if (!started.current) started.current = Date.now();
    const id = window.setInterval(() => {
      const p = (Date.now() - started.current) / SLIDE_MS;
      if (p >= 1) go(i + 1);
      else setProgress(p);
    }, 80);
    return () => window.clearInterval(id);
  }, [i, last, paused, go]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "ArrowRight" || e.key === " ") go(i + 1);
      if (e.key === "ArrowLeft") go(i - 1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [i, go]);

  // Holding pauses the slide; the time held is added back on release.
  const heldAt = useRef(0);
  function hold() {
    heldAt.current = Date.now();
    setPaused(true);
  }
  function release() {
    if (!heldAt.current) return;
    started.current += Date.now() - heldAt.current;
    heldAt.current = 0;
    setPaused(false);
  }

  function tap(e: React.MouseEvent<HTMLDivElement>) {
    if (i >= last) return;
    const rect = e.currentTarget.getBoundingClientRect();
    go(e.clientX - rect.left < rect.width * 0.3 ? i - 1 : i + 1);
  }

  const color = SLIDE_ACCENTS[Math.min(i, SLIDE_ACCENTS.length - 1)];

  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-bg font-pixel uppercase text-warm sm:py-6">
      <button
        onClick={() => go(i - 1)}
        aria-label="Previous"
        className="mr-5 hidden h-11 w-11 items-center justify-center border-[3px] border-border text-cream transition-colors hover:border-cream disabled:opacity-0 sm:flex"
        disabled={i === 0}
      >
        &larr;
      </button>

      <div
        className="relative flex h-[100dvh] w-full max-w-[460px] cursor-pointer select-none flex-col bg-bg-raised px-6 pt-4 pb-6 sm:h-[min(860px,calc(100dvh-48px))] sm:border-[3px] sm:border-border"
        onClick={tap}
        onPointerDown={hold}
        onPointerUp={release}
        onPointerLeave={release}
      >
        <div className="flex gap-1">
          {Array.from({ length: total }, (_, k) => (
            <div key={k} className="h-1 flex-1 bg-border">
              <div
                className="h-full bg-cream"
                style={{ width: k < i ? "100%" : k === i ? (i >= last ? "100%" : `${progress * 100}%`) : "0%" }}
              />
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between text-xs">
          <Link href="/" onClick={(e) => e.stopPropagation()} className="flex items-center gap-2 text-cream hover:text-lime">
            <span className="inline-block h-3 w-3" style={{ backgroundColor: color }} />
            Git City Wrapped
          </Link>
          <span className="text-muted">{i + 1}/{total}</span>
        </div>

        <div key={i} className="mt-8 min-h-0 flex-1">
          {i < last ? slides[i](color) : <CardSlide data={data} onReplay={() => go(0)} />}
        </div>
      </div>

      <button
        onClick={() => go(i + 1)}
        aria-label="Next"
        className="ml-5 hidden h-11 w-11 items-center justify-center border-[3px] border-border text-cream transition-colors hover:border-cream disabled:opacity-0 sm:flex"
        disabled={i >= last}
      >
        &rarr;
      </button>
    </main>
  );
}
