// Satori (next/og) cards for Git City Wrapped. Every multi-child div needs
// display:flex. Dark Git City surfaces, one accent colour per card.

import type { ReactNode } from "react";
import { OG } from "@/lib/og/devHero";
import {
  MONTHS,
  WEEKDAYS,
  WRAPPED_YEAR,
  WRAPPED_ACCENTS,
  WRAPPED_FORMATS,
  SITE,
  VS_ROWS,
  compact,
  vsResult,
  type WrappedData,
  type WrappedStyle,
  type WrappedAccent,
  type WrappedFormat,
} from "@/lib/wrapped-shared";

export { WRAPPED_STYLES, WRAPPED_ACCENTS, WRAPPED_FORMATS, SITE } from "@/lib/wrapped-shared";
export type { WrappedStyle, WrappedAccent, WrappedFormat } from "@/lib/wrapped-shared";

type Accent = (typeof WRAPPED_ACCENTS)[WrappedAccent];

function alpha(hex: string, a: number) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

// ─── Pieces ───────────────────────────────────────────────────

function Label({ children, color = OG.muted, size = 22 }: { children: ReactNode; color?: string; size?: number }) {
  return <div style={{ display: "flex", fontSize: size, color, letterSpacing: 1 }}>{children}</div>;
}

function Avatar({ url, size, accent }: { url: string; size: number; accent: Accent }) {
  return (
    <div style={{ display: "flex", width: size, height: size, border: `4px solid ${accent.main}`, backgroundColor: OG.cardBg }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} width={size - 8} height={size - 8} style={{ imageRendering: "pixelated" }} />
    </div>
  );
}

// The year as a contribution grid of square pixels, 7 rows by week columns.
export function PixelGrid({ grid, width, accent, cell }: { grid: number[]; width: number; accent: Accent; cell?: number }) {
  const weeks = Math.ceil(grid.length / 7);
  const gap = 3;
  const size = cell ?? Math.floor((width - gap * (weeks - 1)) / weeks);
  const shades = [alpha(accent.main, 0.08), alpha(accent.main, 0.3), alpha(accent.main, 0.55), alpha(accent.main, 0.8), accent.main];
  const cols = [];
  for (let w = 0; w < weeks; w++) {
    const cells = [];
    for (let d = 0; d < 7; d++) {
      const v = grid[w * 7 + d];
      cells.push(<div key={d} style={{ width: size, height: size, backgroundColor: v == null ? "transparent" : shades[v] }} />);
    }
    cols.push(<div key={w} style={{ display: "flex", flexDirection: "column", gap }}>{cells}</div>);
  }
  return <div style={{ display: "flex", gap }}>{cols}</div>;
}

function MonthBars({ months, color, height, width }: { months: number[]; color: string; height: number; width: number }) {
  const max = Math.max(1, ...months);
  const gap = 8;
  const bw = Math.floor((width - gap * 11) / 12);
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap, height }}>
      {months.map((m, i) => {
        const h = Math.max(6, Math.round((m / max) * height / 6) * 6);
        return <div key={i} style={{ width: bw, height: h, backgroundColor: color }} />;
      })}
    </div>
  );
}

function StreakBlocks({ days, color, max = 10 }: { days: number; color: string; max?: number }) {
  const filled = Math.min(max, Math.max(1, Math.round((Math.min(days, 100) / 100) * max)));
  return (
    <div style={{ display: "flex", gap: 6 }}>
      {Array.from({ length: max }, (_, i) => (
        <div key={i} style={{ width: 18, height: 18, backgroundColor: i < filled ? color : alpha(color, 0.18) }} />
      ))}
    </div>
  );
}

// Small pixel tower for the title badge; height grows with the title tier.
function MiniTower({ contributions, color }: { contributions: number; color: string }) {
  const rows = contributions >= 10000 ? 8 : contributions >= 5000 ? 7 : contributions >= 2000 ? 6 : contributions >= 800 ? 5 : contributions >= 300 ? 4 : contributions >= 100 ? 3 : 2;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 0 }}>
      <div style={{ width: 8, height: 12, backgroundColor: color }} />
      <div style={{ display: "flex", flexDirection: "column", gap: 4, padding: 6, borderTop: `5px solid ${color}`, borderLeft: `3px solid ${alpha(color, 0.4)}`, borderRight: `3px solid ${alpha(color, 0.4)}`, backgroundColor: OG.cardBg }}>
        {Array.from({ length: rows }, (_, r) => (
          <div key={r} style={{ display: "flex", gap: 4 }}>
            {[0, 1, 2].map((c) => (
              <div key={c} style={{ width: 9, height: 9, backgroundColor: (r * 5 + c * 3) % 7 > 1 ? color : alpha(color, 0.15) }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function LanguageBar({ data, accent, width }: { data: WrappedData; accent: Accent; width: number }) {
  const langs = data.languages.slice(0, 4);
  if (!langs.length) return null;
  const shades = [accent.main, alpha(accent.main, 0.6), alpha(accent.main, 0.35), alpha(accent.main, 0.18)];
  const total = langs.reduce((s, l) => s + l.pct, 0) || 1;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14, width }}>
      <div style={{ display: "flex", width, height: 22, gap: 4 }}>
        {langs.map((l, i) => (
          <div key={l.name} style={{ width: Math.max(10, Math.round((l.pct / total) * (width - 4 * (langs.length - 1)))), height: 22, backgroundColor: shades[i] }} />
        ))}
      </div>
      <div style={{ display: "flex", gap: 26, flexWrap: "wrap" }}>
        {langs.map((l, i) => (
          <div key={l.name} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 21, color: OG.cream }}>
            <div style={{ width: 14, height: 14, backgroundColor: shades[i] }} />
            {`${l.name} ${l.pct}%`}
          </div>
        ))}
      </div>
    </div>
  );
}

function Footer({ accent, width }: { accent: Accent; width: number }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 22, color: OG.cream }}>
        <div style={{ width: 16, height: 16, backgroundColor: accent.main }} />
        {SITE}
      </div>
      <Label size={20} color={OG.dim}>{`WRAPPED ${WRAPPED_YEAR}`}</Label>
    </div>
  );
}

function Tile({ children, bg = OG.raised, border = OG.border, style }: { children: ReactNode; bg?: string; border?: string; style?: React.CSSProperties }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", backgroundColor: bg, border: `3px solid ${border}`, padding: 26, ...style }}>
      {children}
    </div>
  );
}

function fitSize(text: string, base: number, maxChars: number) {
  return text.length > maxChars ? Math.floor((base * maxChars) / text.length) : base;
}

// ─── Styles ───────────────────────────────────────────────────

const PAD = 60;

function Header({ data, accent, width }: { data: WrappedData; accent: Accent; width: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 30, width }}>
      <Avatar url={data.avatarUrl} size={140} accent={accent} />
      <div style={{ display: "flex", flexDirection: "column", gap: 10, flex: 1 }}>
        <div style={{ display: "flex", fontSize: 78, color: OG.cream, lineHeight: 1 }}>{`MY ${data.year}`}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Label size={26} color={OG.muted}>{`@${data.login}`}</Label>
          {data.topPercent != null && (
            <div style={{ display: "flex", backgroundColor: accent.main, color: accent.ink, fontSize: 22, padding: "6px 12px" }}>{`TOP ${data.topPercent}%`}</div>
          )}
        </div>
      </div>
    </div>
  );
}

function BentoCard({ data, accent, w, fill }: { data: WrappedData; accent: Accent; w: number; fill: boolean }) {
  const inner = w - PAD * 2;
  const gap = 18;
  const third = Math.floor((inner - gap * 2) / 3);
  const contribs = data.contributions.toLocaleString("en-US");
  return (
    <div style={{ display: "flex", flexDirection: "column", gap, width: inner, ...(fill ? { flex: 1 } : {}), justifyContent: "space-between", paddingBottom: fill ? 40 : 0 }}>
      <Header data={data} accent={accent} width={inner} />
      <div style={{ display: "flex", gap, marginTop: 12 }}>
        <Tile bg={accent.main} border={accent.main} style={{ width: inner - third - gap, height: 330 }}>
          <Label color={alpha("#0d0d0f", 0.7)}>CONTRIBUTIONS</Label>
          <div style={{ display: "flex", fontSize: fitSize(contribs, 150, 6), color: accent.ink, lineHeight: 1 }}>{contribs}</div>
          <MonthBars months={data.months} color={accent.ink} height={66} width={inner - third - gap - 58} />
        </Tile>
        <Tile style={{ width: third, height: 330 }}>
          <Label>STREAK</Label>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ display: "flex", fontSize: 110, color: OG.cream, lineHeight: 1 }}>{data.longestStreak}</div>
            <Label size={22} color={OG.cream}>days in a row</Label>
          </div>
          <StreakBlocks days={data.longestStreak} color={accent.main} max={8} />
        </Tile>
      </div>
      <div style={{ display: "flex", gap }}>
        {[
          ["BEST MONTH", MONTHS[data.bestMonth].slice(0, 3)],
          ["BEST DAY", WEEKDAYS[data.bestWeekday].slice(0, 3)],
          ["STARS", compact(data.stars)],
        ].map(([label, value]) => (
          <Tile key={label} style={{ width: third, height: 170 }}>
            <Label>{label}</Label>
            <div style={{ display: "flex", fontSize: 64, color: OG.cream, lineHeight: 1 }}>{value}</div>
          </Tile>
        ))}
      </div>
      <Tile style={{ width: inner, gap: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Label>LANGUAGES</Label>
          <div style={{ display: "flex", fontSize: 30, color: OG.cream }}>{data.languages[0]?.name ?? "—"}</div>
        </div>
        <LanguageBar data={data} accent={accent} width={inner - 58} />
      </Tile>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", border: `3px solid ${accent.main}`, padding: "18px 26px", width: inner }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <Label>BUILDING CLASS</Label>
          <div style={{ display: "flex", fontSize: 50, color: accent.main, lineHeight: 1 }}>{data.title.name.toUpperCase()}</div>
        </div>
        <MiniTower contributions={data.contributions} color={accent.main} />
      </div>
      <div style={{ display: "flex", marginTop: 6 }}>
        <PixelGrid grid={data.grid} width={inner} accent={accent} />
      </div>
    </div>
  );
}

function PosterCard({ data, accent, w, fill }: { data: WrappedData; accent: Accent; w: number; fill: boolean }) {
  const inner = w - PAD * 2;
  const row = (label: string, value: string) => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", borderTop: `3px solid ${alpha(accent.ink, 0.85)}`, paddingTop: 18, width: inner - 80 }}>
      <Label size={26} color={accent.ink}>{label}</Label>
      <div style={{ display: "flex", fontSize: 92, color: accent.ink, lineHeight: 1 }}>{value}</div>
    </div>
  );
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 30, width: inner, backgroundColor: accent.main, padding: 40, ...(fill ? { flex: 1 } : {}), justifyContent: "space-between" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
        <div style={{ display: "flex", border: `4px solid ${accent.ink}` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={data.avatarUrl} width={120} height={120} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, flex: 1 }}>
          <div style={{ display: "flex", fontSize: 74, color: accent.ink, lineHeight: 1 }}>{`MY ${data.year}`}</div>
          <Label size={26} color={accent.ink}>{`@${data.login}`}</Label>
        </div>
        {data.topPercent != null && (
          <div style={{ display: "flex", backgroundColor: accent.ink, color: accent.main, fontSize: 24, padding: "8px 14px" }}>{`TOP ${data.topPercent}%`}</div>
        )}
      </div>
      <div style={{ display: "flex", backgroundColor: accent.ink, padding: 16 }}>
        <PixelGrid grid={data.grid} width={inner - 112} accent={accent} />
      </div>
      <div style={{ display: "flex", gap: 40 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, width: (inner - 120) / 2 }}>
          <Label size={22} color={alpha("#0d0d0f", 0.65)}>TOP LANGUAGES</Label>
          {(data.languages.length ? data.languages : [{ name: "—", pct: 0 }]).slice(0, 4).map((l, i) => (
            <div key={l.name} style={{ display: "flex", gap: 14, fontSize: 30, color: accent.ink }}>
              <div style={{ display: "flex", color: alpha("#0d0d0f", 0.5) }}>{i + 1}</div>
              {l.name}
            </div>
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, width: (inner - 120) / 2 }}>
          <Label size={22} color={alpha("#0d0d0f", 0.65)}>PEAK MOMENTS</Label>
          <div style={{ display: "flex", fontSize: 30, color: accent.ink }}>{MONTHS[data.bestMonth]}</div>
          <Label size={20} color={alpha("#0d0d0f", 0.6)}>best month</Label>
          <div style={{ display: "flex", fontSize: 30, color: accent.ink }}>{`${WEEKDAYS[data.bestWeekday]}s`}</div>
          <Label size={20} color={alpha("#0d0d0f", 0.6)}>best day</Label>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
        {row("CONTRIBUTIONS", data.contributions.toLocaleString("en-US"))}
        {row("DAY STREAK", String(data.longestStreak))}
        {row("STARS", compact(data.stars))}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 22, color: accent.ink }}>
          <div style={{ width: 16, height: 16, backgroundColor: accent.ink }} />
          {SITE}
        </div>
        <Label size={22} color={accent.ink}>{data.title.name.toUpperCase()}</Label>
      </div>
    </div>
  );
}

function HeadlineCard({ data, accent, w, fill }: { data: WrappedData; accent: Accent; w: number; fill: boolean }) {
  const inner = w - PAD * 2;
  const half = Math.floor((inner - 18) / 2);
  const num = data.contributions.toLocaleString("en-US");
  const box = (label: string, value: string, filled = false) => (
    <div key={label} style={{ display: "flex", flexDirection: "column", gap: 14, width: half, padding: 22, backgroundColor: filled ? accent.main : "transparent", border: `3px solid ${filled ? accent.main : alpha(accent.main, 0.5)}` }}>
      <Label size={20} color={filled ? alpha("#0d0d0f", 0.7) : accent.main}>{label}</Label>
      <div style={{ display: "flex", fontSize: 44, color: filled ? accent.ink : OG.cream, lineHeight: 1 }}>{value}</div>
    </div>
  );
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, width: inner, ...(fill ? { flex: 1 } : {}), justifyContent: "space-between", paddingBottom: fill ? 40 : 0 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Avatar url={data.avatarUrl} size={70} accent={accent} />
          <Label size={26} color={OG.cream}>{`@${data.login}`}</Label>
        </div>
        <Label size={26} color={OG.muted}>{String(data.year)}</Label>
      </div>
      <div style={{ display: "flex", fontSize: 48, color: OG.cream, marginTop: 30 }}>This year I shipped</div>
      <div style={{ display: "flex", fontSize: fitSize(num, 210, 5), color: accent.main, lineHeight: 0.95 }}>{num}</div>
      <div style={{ display: "flex", fontSize: 56, color: OG.cream, lineHeight: 1.15 }}>
        {data.topPercent != null ? `contributions. Top ${data.topPercent}% of devs.` : "contributions."}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 18, marginTop: 26 }}>
        {box("STREAK", `${data.longestStreak} days`, true)}
        {box("STARS", compact(data.stars))}
        {box("BEST MONTH", MONTHS[data.bestMonth])}
        {box("BEST DAY", WEEKDAYS[data.bestWeekday])}
        {box("TOP LANGUAGE", data.languages[0]?.name ?? "—")}
        {box("BUILDING CLASS", data.title.name, true)}
      </div>
      {data.languages.length > 1 && (
        <Label size={20} color={OG.muted}>{`ALSO: ${data.languages.slice(1).map((l) => l.name.toUpperCase()).join(" · ")}`}</Label>
      )}
      <div style={{ display: "flex", marginTop: 8 }}>
        <PixelGrid grid={data.grid} width={inner} accent={accent} />
      </div>
    </div>
  );
}

// ─── Frame ────────────────────────────────────────────────────

export function wrappedCard(data: WrappedData, style: WrappedStyle, accentKey: WrappedAccent, format: WrappedFormat) {
  const accent = WRAPPED_ACCENTS[accentKey];
  const { w, h } = WRAPPED_FORMATS[format];
  // Story keeps the card layout inside IG/WhatsApp safe zones (top ~250, bottom ~340).
  const fill = true;
  const body =
    style === "poster" ? <PosterCard data={data} accent={accent} w={w} fill={fill} /> :
    style === "headline" ? <HeadlineCard data={data} accent={accent} w={w} fill={fill} /> :
    <BentoCard data={data} accent={accent} w={w} fill={fill} />;
  const inner = w - PAD * 2;
  return (
    <div
      style={{
        width: w,
        height: h,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
        padding: format === "story" ? `250px ${PAD}px 330px` : PAD,
        backgroundColor: OG.bg,
        fontFamily: "Silkscreen",
      }}
    >
      {body}
      {style !== "poster" && <Footer accent={accent} width={inner} />}
    </div>
  );
}

// 1200x630 link preview: one short big line + the stat strip, per og-images-short.
export function wrappedOg(data: WrappedData) {
  const accent = WRAPPED_ACCENTS.lime;
  const stats: [string, string][] = [
    ["CONTRIBUTIONS", compact(data.contributions)],
    ["STREAK", `${data.longestStreak}D`],
    ["STARS", compact(data.stars)],
  ];
  return (
    <div style={{ width: 1200, height: 630, display: "flex", backgroundColor: OG.bg, fontFamily: "Silkscreen", padding: 64, gap: 56 }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 640 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <Avatar url={data.avatarUrl} size={110} accent={accent} />
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ display: "flex", fontSize: 30, color: OG.cream }}>{`@${data.login}`}</div>
            {data.topPercent != null && (
              <div style={{ display: "flex", backgroundColor: accent.main, color: accent.ink, fontSize: 22, padding: "4px 10px" }}>{`TOP ${data.topPercent}%`}</div>
            )}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 64, color: OG.cream, lineHeight: 1.05 }}>{`My ${data.year}`}</div>
          <div style={{ display: "flex", fontSize: 64, color: accent.main, lineHeight: 1.05 }}>in code</div>
        </div>
        <div style={{ display: "flex", gap: 40 }}>
          {stats.map(([l, v]) => (
            <div key={l} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <div style={{ display: "flex", fontSize: 52, color: OG.cream, lineHeight: 1 }}>{v}</div>
              <Label size={18}>{l}</Label>
            </div>
          ))}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", flex: 1, gap: 18 }}>
        <MiniTowerLarge contributions={data.contributions} color={accent.main} />
        <div style={{ display: "flex", fontSize: 28, color: accent.main }}>{data.title.name.toUpperCase()}</div>
      </div>
    </div>
  );
}

function MiniTowerLarge({ contributions, color }: { contributions: number; color: string }) {
  return (
    <div style={{ display: "flex", transform: "scale(2.6)", transformOrigin: "bottom center", marginBottom: 10 }}>
      <MiniTower contributions={contributions} color={color} />
    </div>
  );
}

// 1200x630 head-to-head card: both faces, the winner line, four bars.
export function wrappedVsCard(a: WrappedData, b: WrappedData) {
  const { wins, winner, headline } = vsResult(a, b);
  const lime = WRAPPED_ACCENTS.lime.main;
  const face = (d: WrappedData, i: 0 | 1) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, width: 230 }}>
      <div style={{ display: "flex", border: `4px solid ${winner === i ? lime : OG.border}` }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={d.avatarUrl} width={110} height={110} />
      </div>
      <div style={{ display: "flex", fontSize: 22, color: winner === i ? lime : OG.cream }}>{`@${d.login}`.slice(0, 18)}</div>
    </div>
  );
  return (
    <div style={{ width: 1200, height: 630, display: "flex", flexDirection: "column", backgroundColor: OG.bg, fontFamily: "Silkscreen", padding: "48px 72px", gap: 26 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        {face(a, 0)}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
          <div style={{ display: "flex", fontSize: 20, color: OG.muted }}>{`HEAD TO HEAD · ${a.year}`}</div>
          <div style={{ display: "flex", fontSize: Math.min(52, Math.floor(620 / (headline.length * 0.68))), color: OG.cream }}>{headline.toUpperCase()}</div>
          <div style={{ display: "flex", backgroundColor: lime, color: OG.bg, fontSize: 24, padding: "6px 14px" }}>{`${Math.max(...wins)}-${Math.min(...wins)}`}</div>
        </div>
        {face(b, 1)}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        {VS_ROWS.map((r) => {
          const x = r.get(a);
          const y = r.get(b);
          const share = x + y === 0 ? 0.5 : x / (x + y);
          return (
            <div key={r.key} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
                <div style={{ display: "flex", fontSize: 34, color: x >= y ? OG.cream : OG.dim }}>{r.fmt(x)}</div>
                <div style={{ display: "flex", fontSize: 18, color: OG.muted }}>{r.label.toUpperCase()}</div>
                <div style={{ display: "flex", fontSize: 34, color: y >= x ? OG.cream : OG.dim }}>{r.fmt(y)}</div>
              </div>
              <div style={{ display: "flex", height: 14, gap: 4 }}>
                <div style={{ display: "flex", width: `${Math.round(share * 100)}%`, height: 14, backgroundColor: x > y ? lime : OG.borderLight }} />
                <div style={{ display: "flex", flex: 1, height: 14, backgroundColor: y > x ? lime : OG.borderLight }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
