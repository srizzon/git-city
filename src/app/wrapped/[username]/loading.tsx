import { getWrappedLang } from "@/lib/wrapped-lang";

export default async function Loading() {
  const pt = (await getWrappedLang()) === "pt";
  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-bg font-pixel uppercase">
      <p className="animate-pulse text-sm text-muted">{pt ? "Abrindo seu ano…" : "Unwrapping your year…"}</p>
    </main>
  );
}
