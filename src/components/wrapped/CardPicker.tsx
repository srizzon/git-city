"use client";

import { ChevronLeft } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ACCENTS, FORMATS, cardsFor, renderCard, type Card, type FormatId } from "./px/cards";
import { loadBayMap, type BayMap } from "./px/bay-map";
import type { View } from "./px/view";
import { fmt, tr } from "./px/core";
import { shareTargets, CopyButton } from "./ShareSheet";
import { shareUrl, track } from "@/lib/wrapped-track";

// Share: pick a card, a colour and where it goes (Stories 9:16 or Feed/X/LinkedIn 4:5),
// then share the image (phones) or save it and post it (desktop). Laid out in story units.

const CW = 222;
const CH = (CW * 16) / 9;
const CY = 74;
const EXPORT_SCALE = 3; // 1080x1920 stories, 1200x1500 posts

export const WRAPPED_HOME = "https://thegitcity.com/wrapped";

export function shareLine(v: View) {
  return tr(
    `My ${v.year} in code: ${fmt(v.total)} contributions. Make your Git City Wrapped:`,
    `Meu ${v.year} em código: ${fmt(v.total)} contribuições. Faça o seu Git City Wrapped:`,
  );
}

function toBlob(c: HTMLCanvasElement): Promise<Blob> {
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("no image"))), "image/png"));
}

export function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/** What a share sends: the post text, the link and the image's file name (without the card and format). */
export interface ShareInfo {
  text: string;
  url: string;
  file: string;
}

/** `list`: a story's own cards (its Share button); without it, the end-of-Wrapped cards.
 * `share`: what the post says and links to; the dev's own Wrapped by default. No `onBack`, no back button. */
export default function CardPicker({ v, img, onBack, list, dy = 0, share: info, from = "finale", fromStory = null, self }: { v: View; img: HTMLImageElement; onBack?: () => void; list?: Card[]; /** How far the 640 stage sits below the screen's top on a tall phone: the header and footer stay on the screen's edges. */ dy?: number; share?: ShareInfo; /** Analytics: where the carousel was opened from, and the story's id. */ from?: string; fromStory?: string | null; self?: boolean }) {
  const [map, setMap] = useState<BayMap | null>(null);
  const [ci, setCi] = useState(0);
  const [ai, setAi] = useState(0);
  const [fi, setFi] = useState<FormatId>("story");
  const [sheet, setSheet] = useState(false);
  const [busy, setBusy] = useState(false);
  const drag = useRef<{ x: number } | null>(null);

  useEffect(() => {
    if (!v.lot) return;
    loadBayMap().then(setMap).catch(() => setMap(null));
  }, [v.lot]);

  const cards = useMemo(() => list ?? cardsFor(v, !!map), [list, v, map]);
  // Cards that draw other people's avatars redraw once those have loaded.
  const [loaded, setLoaded] = useState(0);
  useEffect(() => {
    let live = true;
    Promise.all(cards.map((c) => c.ready)).then(() => live && setLoaded((n) => n + 1));
    return () => {
      live = false;
    };
  }, [cards]);
  const at = Math.min(ci, cards.length - 1);
  const acc = ACCENTS[ai][1];
  const F = FORMATS.find((f) => f.id === fi)!;
  const cw = Math.min(CW * 1.25, (CH * F.w) / F.h);
  const ch = (cw * F.h) / F.w;
  const step = cw + 16;

  // Thumbnails at screen density, redrawn when the colour, format or map changes.
  const thumbs = useMemo(() => cards.map((c) => renderCard(c, { v, img, acc, map }, fi, 2).toDataURL()), [cards, v, img, acc, map, fi, loaded]); // eslint-disable-line react-hooks/exhaustive-deps

  const full = () => toBlob(renderCard(cards[at], { v, img, acc, map }, fi, EXPORT_SCALE));
  const sent = info ?? { text: shareLine(v), url: WRAPPED_HOME, file: `git-city-wrapped-${v.login}` };
  // Every link that leaves carries who shared it and where (see ANALYTICS.md).
  const linkFor = (source: string) => shareUrl(sent.url, v.login, source);
  const what = () => ({ login: v.login.toLowerCase(), self, from, story: fromStory, card: cards[at]?.id, card_index: at, cards: cards.length, format: fi, accent: ACCENTS[ai][0] });
  const fileName = `${sent.file}-${cards[at].id}-${fi}.png`;

  async function share() {
    if (busy) return;
    setBusy(true);
    try {
      const blob = await full();
      const file = new File([blob], fileName, { type: "image/png" });
      const data = { files: [file], text: `${sent.text} ${linkFor("native")}` };
      if (navigator.canShare?.(data)) {
        // Resolves when the person picked an app and sent it; rejects when they backed out.
        const result = await navigator.share(data).then(() => "sent", (e: unknown) => (e instanceof Error && e.name === "AbortError" ? "cancelled" : "error"));
        track("card_shared", { ...what(), method: "native", result });
      } else {
        download(blob, fileName);
        track("card_shared", { ...what(), method: "download", result: "saved" });
        setSheet(true);
      }
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    download(await full(), fileName);
    track("card_saved", what());
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "ArrowRight") setCi((c) => Math.min(cards.length - 1, c + 1));
      if (e.key === "ArrowLeft") setCi((c) => Math.max(0, c - 1));
      if (e.key === "Escape") onBack?.();
    }
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [cards.length, onBack]);

  const stop = (e: React.SyntheticEvent) => e.stopPropagation();

  return (
    <div
      className="absolute inset-0 z-20 bg-[#0d0d0f]"
      onClick={stop}
      onPointerDown={(e) => {
        e.stopPropagation();
        drag.current = { x: e.clientX };
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        if (!drag.current) return;
        const dx = e.clientX - drag.current.x;
        drag.current = null;
        if (Math.abs(dx) > 30) setCi((c) => Math.max(0, Math.min(cards.length - 1, c + (dx < 0 ? 1 : -1))));
      }}
    >
      <div className="absolute left-0 right-0 flex justify-center gap-2" style={{ top: 21 - dy }}>
        {FORMATS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFi(f.id)}
            style={{ height: 30, padding: "0 12px", fontSize: 12, borderWidth: 2 }}
            className={fi === f.id ? "!border-[#e8dcc8] !bg-[#e8dcc8] !text-[#0d0d0f]" : "!bg-transparent !text-[#8c8c9c]"}
          >
            {f.name}
          </button>
        ))}
      </div>
      {onBack && <button onClick={onBack} aria-label={tr("Back", "Voltar")} className="absolute flex items-center !border-0 !bg-transparent !p-0 text-[#8c8c9c] hover:text-[#e8dcc8]" style={{ top: 20 - dy, left: 36, width: 32, height: 32 }}>
        <ChevronLeft size={16} aria-hidden />
      </button>}

      {cards.map((c, i) => {
        const off = i - at;
        if (Math.abs(off) > 1) return null;
        const k = 1 - Math.min(1, Math.abs(off)) * 0.12;
        return (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={c.id}
            src={thumbs[i]}
            alt={c.name}
            draggable={false}
            onClick={() => setCi(i)}
            className="absolute"
            style={{
              left: 180 - cw / 2,
              top: CY + (CH - ch) / 2,
              width: cw,
              height: ch,
              border: "2px solid #2a2a30",
              transform: `translateX(${off * step}px) scale(${k})`,
              opacity: 1 - Math.min(1, Math.abs(off)) * 0.55,
              transition: "transform .3s ease-out, opacity .3s",
              imageRendering: "auto",
            }}
          />
        );
      })}

      <p className="absolute left-0 right-0 text-center text-[12px] text-[#e8dcc8]" style={{ top: CY + CH + 12, letterSpacing: 1 }}>
        {cards[at]?.name}
      </p>
      <div className="absolute left-0 right-0 flex justify-center gap-1" style={{ top: CY + CH + 34 }}>
        {cards.map((c, i) => (
          <span key={c.id} style={{ width: i === at ? 10 : 6, height: 4, background: i === at ? "#e8dcc8" : "#2a2a30" }} />
        ))}
      </div>
      <div className="absolute left-0 right-0 flex justify-center gap-[14px]" style={{ top: 526 }}>
        {ACCENTS.map(([n, c], i) => (
          <button
            key={n}
            aria-label={tr(`${n} colour`, `Cor ${n}`)}
            onClick={() => setAi(i)}
            style={{ width: 22, height: 22, padding: 0, background: c, borderColor: i === ai ? "#e8dcc8" : "transparent" }}
          />
        ))}
      </div>
      <div className="share on" style={{ top: 576 + dy }}>
        <button className="main" onClick={share} disabled={busy}>
          {busy ? "..." : tr("Share", "Compartilhar")}
        </button>
        <button className="alt" onClick={save}>
          {tr("Save", "Salvar")}
        </button>
      </div>

      {sheet && (
        <div className="absolute inset-0 z-30 flex items-end bg-[#0d0d0fcc]" onClick={() => setSheet(false)}>
          <div className="w-full space-y-4 border-t-[3px] border-[#2a2a30] bg-[#0d0d0f] p-5" onClick={stop}>
            <p className="text-[12px] normal-case leading-relaxed text-[#8c8c9c]">{tr("The image is saved. Post it with your link:", "A imagem foi salva. Poste com o seu link:")}</p>
            <div className="grid grid-cols-3 gap-2">
              {shareTargets(linkFor, sent.text).map((s) => (
                <a key={s.name} href={s.href} onClick={() => track("share_target_clicked", { ...what(), target: s.name.toLowerCase() })} target="_blank" rel="noopener noreferrer" className="border-[3px] border-[#2a2a30] py-2 text-center text-[11px] text-[#e8dcc8] hover:border-[#e8dcc8]">
                  {s.name}
                </a>
              ))}
            </div>
            <CopyButton value={linkFor("copy")} onCopy={() => track("link_copied", what())} label={tr("Copy link", "Copiar link")} doneLabel={tr("Copied", "Copiado")} className="w-full !border-[#c8e64a] !bg-[#c8e64a] py-3 text-[12px] !text-[#0d0d0f]" />
          </div>
        </div>
      )}
    </div>
  );
}
