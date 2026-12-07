"use client";

import { useEffect, useRef, useState } from "react";
import type { WrappedData } from "@/lib/wrapped-shared";
import CardPicker from "./CardPicker";
import type { Card } from "./px/cards";
import { H, W, fontReady, loadAvatar, setLang, tr, type WLang } from "./px/core";
import { makeView, type View } from "./px/view";
import { vsCards, vsHeadline } from "./px/stories/vs-cards";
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
    text: tr(`@${x.login} vs @${y.login}, ${x.year} on GitHub: ${vsHeadline(x, y)}. Put yours next to a friend's:`, `@${x.login} vs @${y.login}, ${x.year} no GitHub: ${vsHeadline(x, y)}. Compare o seu com um amigo:`),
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
