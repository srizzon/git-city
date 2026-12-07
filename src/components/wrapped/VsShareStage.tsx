"use client";

import { useEffect, useRef, useState } from "react";
import { vsResult, type WrappedData } from "@/lib/wrapped-shared";
import CardPicker from "./CardPicker";
import type { Card } from "./px/cards";
import { H, W, fontReady, loadAvatar, setLang, tr, type WLang } from "./px/core";
import { makeView, type View } from "./px/view";
import { vsCards } from "./px/stories/vs-cards";
import "./px/wpx.css";
import { arrival, rememberLang, track } from "@/lib/wrapped-track";

// Head to head's share: the same picker as the Wrapped's (Stories or Feed, five colours,
// Share or Save), on a phone-sized stage, with the pair's cards.

export default function VsShareStage({ x, y, lang }: { x: WrappedData; y: WrappedData; lang: WLang }) {
  const box = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);
  const [got, setGot] = useState<{ v: View; img: HTMLImageElement; cards: Card[] } | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setK(Math.min(1, (el.clientWidth - 6) / W));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    rememberLang(lang);
    track("vs_viewed", { a: x.login.toLowerCase(), b: y.login.toLowerCase(), lang, ...arrival() });
  }, [x.login, y.login, lang]);

  useEffect(() => {
    let live = true;
    setLang(lang);
    Promise.all([fontReady(), loadAvatar(x.avatarUrl)]).then(([, img]) => {
      if (!live) return;
      setLang(lang);
      setGot({ v: makeView(x, { resident: null, lot: null }), img, cards: vsCards(x, y) });
    });
    return () => {
      live = false;
    };
  }, [x, y, lang]);

  setLang(lang);
  const share = got && {
    text: vsPost(x, y),
    url: `https://thegitcity.com/wrapped/vs/${x.login}/${y.login}`,
    file: `git-city-vs-${x.login}-${y.login}`,
  };

  return (
    <div ref={box} className="mx-auto w-full max-w-[360px]">
      <div className="relative overflow-hidden border-[3px] border-border" style={{ width: W * k + 6, height: H * k + 6 }}>
        <div className="wpx absolute left-0 top-0 bg-[#0d0d0f]" style={{ width: W, height: H, transform: `scale(${k})`, transformOrigin: "0 0" }}>
          {got && share ? (
            <CardPicker v={got.v} img={got.img} list={got.cards} share={share} from="vs" fromStory={y.login.toLowerCase()} />
          ) : (
            <p className="absolute inset-x-0 text-center text-[12px] text-[#8c8c9c]" style={{ top: 300 }}>
              {lang === "pt" ? "Montando os cards..." : "Drawing the cards..."}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/** The post that goes with a head to head card. Logins without @: on X an @ tags someone else. */
function vsPost(x: WrappedData, y: WrappedData) {
  const { wins, winner } = vsResult(x, y);
  const [a, b] = [x.login, y.login];
  const yr = x.year;
  const cta = tr("Compare yours with a friend's:", "Compare o seu com o de um amigo:");
  if (winner === null) return `${tr(`${a} and ${b} tied ${wins[0]}-${wins[1]} on GitHub in ${yr}.`, `${a} e ${b} empataram em ${wins[0]} a ${wins[1]} no GitHub em ${yr}.`)} ${cta}`;
  const w = winner === 0 ? a : b;
  const l = winner === 0 ? b : a;
  const [hi, lo] = winner === 0 ? wins : [wins[1], wins[0]];
  if (hi === lo) return `${tr(`${a} and ${b} tied ${hi}-${lo} on GitHub in ${yr}, and ${w} took it on contributions.`, `${a} e ${b} empataram em ${hi} a ${lo} no GitHub em ${yr}, e ${w} levou nas contribuições.`)} ${cta}`;
  return `${tr(`${w} beat ${l} ${hi}-${lo} on GitHub in ${yr}.`, `${w} ganhou de ${l} por ${hi} a ${lo} no GitHub em ${yr}.`)} ${cta}`;
}
