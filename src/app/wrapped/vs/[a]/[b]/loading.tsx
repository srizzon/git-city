import { getWrappedLang } from "@/lib/wrapped-lang";

export default async function Loading() {
  const lang = await getWrappedLang();
  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-bg font-pixel uppercase">
      <p className="animate-pulse text-sm text-muted">{lang === "pt" ? "Comparando os dois anos…" : "Comparing both years…"}</p>
    </main>
  );
}
