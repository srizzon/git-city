"use client";

import { useEffect, useRef, useState } from "react";
import { tr } from "./px/core";
import type { Cue } from "./music";
import { chime, text, ticks } from "./px/sound";

// After the stories, before the cards: a short letter from the founder. Thanks, how many devs the
// city has (the only highlight, counting up inside the sentence), and in December, with 100k in
// reach, a push to get there before the year ends. Signed by hand: the signature writes itself.
// A tap while it animates finishes it; once it has settled, a tap goes on. Laid out in 360x640 units.

const GOAL = 100_000;
/** Seconds until everything is on screen. */
const DONE = 5.2;
// Sam's signature, one stroke path in its own box, drawn in the order it was written.
const SIG = { d: "M6 34 C 14 26, 22 12, 26 4 C 22 6, 16 12, 18 18 C 20 24, 28 26, 24 32 C 20 38, 10 36, 8 32 C 16 30, 22 24, 28 26 C 32 28, 34 24, 38 22 C 40 28, 44 28, 46 22 C 48 28, 52 28, 54 22 C 56 28, 60 28, 62 24 C 66 18, 70 4, 72 6 C 74 10, 70 28, 76 28 C 90 28, 100 22, 104 20", vb: "0 0 110 40" };

// Its sounds, on the same clock as its fades: each paragraph lands softly, the count ticks up
// (same ease as the number), the push lands with a chime, the pen signs.
const out3c = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const cuesFor = (devs: number): Cue[] => [
  text(0.3, 0),
  text(0.9, 2, 0.7),
  ...ticks(0.9, 2.5, (t) => Math.round(devs * out3c((t - 0.9) / 1.6)), 0.4),
  chime(2.6, 2, 0.7),
  text(3.0, 4, 0.7),
  { at: 3.6, sfx: "pen", gain: 0.9, duck: true },
];

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const out3 = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
const inOut2 = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

export default function FounderNote({ login, year, devs, onNext, sfx }: { login: string; year: number; devs: number; onNext: () => void; sfx?: (c: Cue) => void }) {
  const [t, setT] = useState(0);
  const t0 = useRef(0);
  // The latest sound callback, read by the frame loop without restarting it.
  const play = useRef(sfx);
  useEffect(() => {
    play.current = sfx;
  });
  useEffect(() => {
    t0.current = performance.now();
    let raf = 0, last = -0.001;
    const CUES = cuesFor(devs);
    const frame = () => {
      const s = (performance.now() - t0.current) / 1000;
      // A tap that finishes the letter jumps the clock: the cues it jumps over stay quiet.
      if (s - last < 0.3) for (const c of CUES) if (c.at > last && c.at <= s) play.current?.(c);
      last = s;
      setT(s);
      if (s < DONE + 0.5) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [devs]);
  const tap = () => {
    if (t < DONE) t0.current = performance.now() - DONE * 1000;
    else onNext();
  };

  const fade = (at: number) => ({ opacity: out3((t - at) / 0.5), transform: `translateY(${(1 - out3((t - at) / 0.5)) * 8}px)` });
  const loc = tr("en-US", "pt-BR"), f = (n: number) => n.toLocaleString(loc);
  const left = Math.max(0, GOAL - devs);
  // In December of the Wrapped's year, with the goal in reach, the letter asks for one last push.
  const now = new Date(), push = left > 0 && devs >= 90_000 && now.getFullYear() === year && now.getMonth() === 11;
  const n = Math.round(devs * out3((t - 0.9) / 1.6));
  const drawn = inOut2(clamp((t - 3.6) / 1.4));

  return (
    <div className="absolute inset-0 flex flex-col px-10 pt-[120px] text-left text-[12px] leading-[2] text-[#e8dcc8]" onClick={tap} style={{ cursor: "pointer" }}>
      <p className="text-[16px]" style={fade(0.3)}>
        {tr(`Hey @${login},`, `Oi, @${login}.`)}
      </p>
      {devs > 0 && (
        <p className="mt-6" style={fade(0.9)}>
          {tr("Today Git City has", "Hoje a Git City tem")}{" "}
          <span className="text-[16px] font-bold text-[#c8e64a]" style={{ fontVariantNumeric: "tabular-nums" }}>
            {f(n)}
          </span>{" "}
          devs. {tr("Each one became a building, and one of them is yours.", "Cada um virou um prédio, e um deles é o seu.")}
        </p>
      )}
      {devs > 0 && (
        <p className="mt-5" style={fade(2.6)}>
          {push
            ? tr(`Only ${f(left)} to go for 100,000. Bring a friend and we close ${year} at 100k.`, `Faltam só ${f(left)} pra 100 mil. Chama um amigo e a gente fecha ${year} nos 100 mil.`)
            : left > 0
              ? tr("Next stop: 100,000.", "A próxima parada é 100 mil.")
              : null}
        </p>
      )}
      <p className="mt-5" style={fade(3.0)}>
        {tr("Thanks for being part of it.", "Obrigado por fazer parte disso.")}
      </p>
      <div className="mt-8 flex w-full items-end justify-between border-t border-[#2a2a30] pt-4" style={fade(3.4)}>
        <svg viewBox={SIG.vb} className="h-[36px] w-[100px]" preserveAspectRatio="xMinYMid meet" aria-label="Samuel">
          <path d={SIG.d} pathLength={1} fill="none" stroke="#e8dcc8" strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" style={{ strokeDasharray: 1, strokeDashoffset: 1 - drawn }} />
        </svg>
        <div className="text-right text-[12px] leading-none" style={{ opacity: clamp((t - 4.6) / 0.5) }}>
          <p className="text-[#e8dcc8]">Samuel</p>
          <p className="mt-1.5 text-[#8c8c9c]">{tr("Founder of Git City", "Fundador da Git City")}</p>
        </div>
      </div>
      {t >= DONE && <p className="absolute inset-x-0 bottom-[48px] text-center text-[12px] text-[#c8e64a]">{tr("Tap to see your cards", "Toque pra ver seus cards")}</p>}
    </div>
  );
}
