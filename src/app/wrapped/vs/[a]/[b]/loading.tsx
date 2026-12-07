import { getWrappedLang } from "@/lib/wrapped-lang";
import WrappedLoading from "@/components/wrapped/WrappedLoading";

export default async function Loading() {
  const pt = (await getWrappedLang()) === "pt";
  return <WrappedLoading vs label={pt ? "Comparando os dois anos…" : "Comparing both years…"} />;
}
