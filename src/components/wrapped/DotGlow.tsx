"use client";

import { useRef } from "react";

// A faint dot grid behind a section: the dots around the cursor light up lime, and a few
// dots blink on their own like contributions. Decorative only; it never takes clicks.

const PITCH = 20;
const DOT = { backgroundImage: "radial-gradient(#26262d 1.5px, transparent 1.6px)", backgroundSize: `${PITCH}px ${PITCH}px` };
const LIT = { backgroundImage: "radial-gradient(var(--color-lime) 1.5px, transparent 1.6px)", backgroundSize: `${PITCH}px ${PITCH}px` };
const MASK = "radial-gradient(160px circle at var(--mx) var(--my), #000, transparent 70%)";

// Seeded, so server and client draw the same blinking dots.
function blinkers(n: number) {
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  return Array.from({ length: n }, () => ({ x: Math.floor(r() * 72), y: Math.floor(r() * 45), d: r() * 4, k: r() }));
}
const BLINK = blinkers(24);

export default function DotGlow({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  const at = (x: number, y: number) => {
    ref.current?.style.setProperty("--mx", `${x}px`);
    ref.current?.style.setProperty("--my", `${y}px`);
  };
  return (
    <section
      ref={ref}
      className={`relative overflow-hidden ${className}`}
      style={{ ["--mx" as string]: "-999px", ["--my" as string]: "-999px" }}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        at(e.clientX - r.left, e.clientY - r.top);
      }}
      onPointerLeave={() => at(-999, -999)}
    >
      <style>{`
        @keyframes dg-blink { 0%, 100% { opacity: 0 } 40%, 60% { opacity: 1 } }
        .dg-blink { animation: dg-blink 4s ease-in-out infinite both }
        @media (prefers-reduced-motion: reduce) { .dg-blink { animation: none; opacity: .6 } }
      `}</style>
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0" style={DOT} />
        <div className="absolute inset-0" style={{ ...LIT, WebkitMask: MASK, mask: MASK }} />
        {BLINK.map((p, i) => (
          <span
            key={i}
            className="dg-blink absolute h-1 w-1"
            style={{ left: p.x * PITCH + PITCH / 2 - 2, top: p.y * PITCH + PITCH / 2 - 2, background: p.k > 0.7 ? "var(--color-lime)" : "#5a6e1a", animationDelay: `${p.d}s` }}
          />
        ))}
      </div>
      <div className="relative">{children}</div>
    </section>
  );
}
