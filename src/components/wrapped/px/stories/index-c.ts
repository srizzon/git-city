import type { StoryDef } from "../story";
import { STORIES_A } from "./index-a";
import { STORIES_B } from "./index-b";
import { firstCommit, lastCommit, vibe } from "./commits";
import { devType } from "./devtype";
import { born, growth, hidden, hours } from "./life";
import { cityLife, hit, stranger } from "./people";
import { chapter } from "./chapter";

// The whole Wrapped in order: January, what you built, the vibe check, the city, who you were,
// and the latest commit to close the book.

const byId = Object.fromEntries([...STORIES_A, ...STORIES_B].map((s) => [s.id, s]));

const SHARE: Record<string, number> = {
  total: 4.5,
  "best-month": 3,
  "first-commit": 5,
  hit: 4,
  hours: 3,
  stranger: 5.5,
  vibe: 3.5,
  "city-life": 3.5,
  "dev-type": 4,
  growth: 4,
};

export const ALL_STORIES: StoryDef[] = [
  byId.opening,
  chapter(1, "The beginning", "O começo"),
  firstCommit,
  growth,
  chapter(2, "What you built", "O que você construiu"),
  byId.total,
  byId["best-month"],
  born,
  byId.repos,
  hit,
  byId.language,
  hidden,
  chapter(3, "Your rhythm", "Seu ritmo"),
  hours,
  byId.streak,
  byId.weekday,
  chapter(4, "The people", "As pessoas"),
  stranger,
  cityLife,
  chapter(5, "Who you were", "Quem você foi"),
  vibe,
  devType,
  lastCommit,
]
  .filter(Boolean)
  .map((s) => (SHARE[s.id] ? { ...s, share: SHARE[s.id] } : s));

/** The stories this dev gets, without chapters that lead nowhere. */
export function playlist(keep: (s: StoryDef) => boolean): StoryDef[] {
  const on = ALL_STORIES.filter((s) => s.chapter || keep(s));
  return on.filter((s, i) => !s.chapter || (on[i + 1] && !on[i + 1].chapter));
}
