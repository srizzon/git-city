import { cookies, headers } from "next/headers";
import { LANG_COOKIE, pickLang, type Lang } from "@/lib/i18n/lang";

/** The Wrapped's language for this visitor: their PT/EN pick, then the browser, then Brazil. */
export async function getWrappedLang(): Promise<Lang> {
  const [c, h] = await Promise.all([cookies(), headers()]);
  return pickLang({ cookie: c.get(LANG_COOKIE)?.value, acceptLanguage: h.get("accept-language"), country: h.get("x-vercel-ip-country") });
}
