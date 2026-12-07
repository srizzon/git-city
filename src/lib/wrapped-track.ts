import posthog from "posthog-js";
import { WRAPPED_YEAR } from "./wrapped-shared";

// Every Wrapped event goes to PostHog as `wrapped_<name>`, with the year (and the Wrapped's language,
// registered once a page knows it).
// The full list, and what each one answers, is in src/components/wrapped/ANALYTICS.md.
// Never throws: analytics must not break the Wrapped.

export type WrappedEvent =
  // Landing
  | "landing_viewed"
  | "search_submitted"
  | "search_invalid"
  | "famous_group_picked"
  | "famous_opened"
  | "famous_compare_clicked"
  | "famous_unwrap_first"
  | "livewall_face_clicked"
  | "livewall_compare_submitted"
  | "vs_submitted"
  | "lang_switched"
  | "home_card_clicked"
  | "not_found_viewed"
  | "ranking_viewed"
  | "ranking_row_clicked"
  // Player
  | "opened"
  | "story_failed"
  | "story_viewed"
  | "story_left"
  | "story_fast_forwarded"
  | "letter_viewed"
  | "finale_viewed"
  | "exited"
  | "replay_clicked"
  | "back_to_landing_clicked"
  | "compare_clicked"
  | "sound_toggled"
  // Sharing
  | "share_opened"
  | "share_closed"
  | "card_shared"
  | "card_saved"
  | "share_target_clicked"
  | "link_copied"
  // Head to head
  | "vs_viewed";

export function track(event: WrappedEvent, props: Record<string, unknown> = {}) {
  try {
    posthog.capture(`wrapped_${event}`, { wrapped_year: WRAPPED_YEAR, ...props });
  } catch {
    // ignore
  }
}

/** The language the Wrapped shows in, on every later event (`wrapped_lang`). */
export function rememberLang(lang: string) {
  try {
    posthog.register({ wrapped_lang: lang });
  } catch {
    // ignore
  }
}

/** The login the visitor typed as their own, on every later event of this browser. */
export function rememberMe(login: string) {
  try {
    posthog.register({ wrapped_me: login.toLowerCase() });
  } catch {
    // ignore
  }
}

/** Share links carry who shared them and where, so a visit can be traced back to the share. */
export function shareUrl(base: string, login: string, source: string) {
  const u = new URL(base);
  u.searchParams.set("ref", login.toLowerCase());
  u.searchParams.set("utm_source", source);
  u.searchParams.set("utm_medium", "share");
  u.searchParams.set("utm_campaign", "wrapped");
  return u.toString();
}

/** How this visit arrived: from a Wrapped share link (and whose), or not. */
export function arrival() {
  if (typeof window === "undefined") return {};
  const q = new URLSearchParams(window.location.search);
  const ref = q.get("ref");
  return {
    from_share: q.get("utm_campaign") === "wrapped" && q.get("utm_medium") === "share",
    shared_by: ref ? ref.toLowerCase() : null,
    share_source: q.get("utm_source"),
    referrer_host: document.referrer ? (() => { try { return new URL(document.referrer).host; } catch { return null; } })() : null,
  };
}
