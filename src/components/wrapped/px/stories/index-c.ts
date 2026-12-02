import type { StoryDef } from "../story";
import { STORIES_A } from "./index-a";
import { STORIES_B } from "./index-b";
import { firstCommit, lastCommit, vibe } from "./commits";
import { devType } from "./devtype";
import { born, growth, hidden, hours } from "./life";
import { cityLife, hit, stranger } from "./people";

// The whole Wrapped in order: January, what you built, the vibe check, the city, who you were,
// and the latest commit to close the book.

const byId = Object.fromEntries([...STORIES_A, ...STORIES_B].map((s) => [s.id, s]));

export const ALL_STORIES: StoryDef[] = [
  byId.opening,
  firstCommit,
  growth,
  byId.total,
  byId["best-month"],
  born,
  byId.repos,
  hit,
  byId.language,
  hours,
  byId.streak,
  byId.weekday,
  stranger,
  hidden,
  vibe,
  cityLife,
  devType,
  lastCommit,
].filter(Boolean);
