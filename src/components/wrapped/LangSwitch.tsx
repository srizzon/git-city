"use client";

import { useRouter } from "next/navigation";
import { LANG_COOKIE, type Lang } from "@/lib/i18n/lang";
import { track } from "@/lib/wrapped-track";

function saveLang(l: Lang) {
  document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
}

// EN | PT in the nav: the pick is saved and wins over the browser's language.
export default function LangSwitch({ lang }: { lang: Lang }) {
  const router = useRouter();
  const pick = (l: Lang) => {
    if (l !== lang) track("lang_switched", { from: lang, to: l });
    saveLang(l);
    router.refresh();
  };
  return (
    <div className="flex gap-3 text-xs">
      {(["en", "pt"] as const).map((l) => (
        <button key={l} onClick={() => pick(l)} aria-pressed={lang === l} className={lang === l ? "text-cream" : "text-muted hover:text-cream"}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
