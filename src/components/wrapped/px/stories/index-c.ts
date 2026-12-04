import type { StoryDef } from "../story";
import type { Card } from "../cards";
import type { View } from "../view";
import { totalCards } from "./total-cards";
import { hitCards } from "./hit-cards";
import { placeCards } from "./place-cards";
import { streakCards } from "./streak-cards";
import { hiddenCards } from "./hidden-cards";
import { outsideCards } from "./outside-cards";
import { crewCards } from "./crew-cards";
import { vibeCards } from "./vibe-cards";
import { cityCards } from "./city-cards";
import { devCardCards } from "./devcard-cards";
import { visitorsCards } from "./visitors-cards";
import { levelCards } from "./level-cards";
import { growthCards } from "./growth-cards";
import { reposCards } from "./repos-cards";
import { STORIES_A } from "./index-a";
import { STORIES_B } from "./index-b";
import { vibe } from "./vibe";
import { firstCommit, firstCommitRewind } from "./first-commit";
import { volumeHook } from "./volume-hook";
import { builtHook } from "./built-hook";
import { totalKeyboard } from "./total-keyboard";
import { cardHook, devCard } from "./dev-card";
import { visitors } from "./visitors";
import { level } from "./level";
import { outsideStreet, outsideTop } from "./outside";
import { crew } from "./crew";
import { years } from "./years";
import { growth } from "./life";
import { hidden } from "./hidden";
import { codingPlace, placeHook } from "./place";
import { streakSnake } from "./streak-snake";
import { born } from "./born";
import { repos1, repos2, repos3, reposHook } from "./top-repos";
import { cityLife } from "./people";
import { hit } from "./hit";
import { languageCard, languageGuess } from "./language-card";
import { languageCards } from "./language-cards";

// The whole Wrapped in order: January, what you built, the vibe check, the city, and the dev's
// card (who you were) to close the book.

const byId = Object.fromEntries([...STORIES_A, ...STORIES_B].map((s) => [s.id, s]));

// Only stories made to be posted get the share button. A story is shareable when all hold:
// 1. It flexes or labels: a number the dev is proud of (big, rare, a multiple, a rank) or a
//    trait people post about themselves (dev type, night owl, vibe). Trivia is not (a date, a
//    commit message, a month name).
// 2. It reads cold: a stranger gets it without the story before it.
// 3. One hero on screen: one big number or label, nothing to explain.
// 4. It can't embarrass: when the value is weak (a small multiple, a low count), no button.
// Value: seconds into the story when the button may show (the player also waits for `end`).
const SHARE: Record<string, number> = {
  total: 4.5,
  hit: 4,
  place: 3.4,
  streak: 3.6,
  hidden: 3.4,
  "outside-top": 2.2,
  crew: 3.6,
  years: 4,
  vibe: 3.5,
  "city-life": 3.5,
  "dev-card": 3,
  visitors: 4.4,
  level: 3.8,
  growth: 4,
  "repos-1": 3,
  language: 3.5,
};

// Each shareable story's own Instagram cards (the share button opens them).
const CARDS: Record<string, (v: View) => Card[]> = {
  total: totalCards,
  hit: hitCards,
  place: placeCards,
  streak: streakCards,
  hidden: hiddenCards,
  "outside-top": outsideCards,
  crew: crewCards,
  vibe: vibeCards,
  "city-life": cityCards,
  "dev-card": devCardCards,
  visitors: visitorsCards,
  level: levelCards,
  growth: growthCards,
  "repos-1": reposCards,
  language: languageCards,
};

export const ALL_STORIES: StoryDef[] = [
  // Order of the approved plan (2026-12-02); stories not redone yet keep their old screens.
  // Cut from the plan: best month, weekday, last commit.
  byId.opening,
  firstCommitRewind,
  firstCommit,
  volumeHook,
  totalKeyboard,
  growth,
  builtHook,
  born,
  reposHook,
  repos3,
  repos2,
  repos1,
  hit,
  languageGuess,
  languageCard,
  placeHook,
  codingPlace,
  streakSnake,
  hidden,
  vibe,
  visitors,
  level,
  cityLife,
  outsideStreet,
  outsideTop,
  crew,
  years,
  // The dev's card closes the book, right before the summary.
  cardHook,
  devCard,
]
  .filter(Boolean)
  .map((s) => (SHARE[s.id] ? { ...s, share: SHARE[s.id] } : s))
  .map((s) => (CARDS[s.id] ? { ...s, cards: CARDS[s.id] } : s));

/** The stories this dev gets. */
export function playlist(keep: (s: StoryDef) => boolean): StoryDef[] {
  return ALL_STORIES.filter(keep);
}
