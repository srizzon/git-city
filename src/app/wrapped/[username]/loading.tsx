import { getWrappedLang } from "@/lib/wrapped-lang";
import WrappedLoading from "@/components/wrapped/WrappedLoading";

export default async function Loading() {
  const pt = (await getWrappedLang()) === "pt";
  return <WrappedLoading label={pt ? "Abrindo seu ano…" : "Unwrapping your year…"} />;
}
