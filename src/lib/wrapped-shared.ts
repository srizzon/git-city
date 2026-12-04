// Wrapped types and constants shared by the server, the card renderer and the client story.

export const WRAPPED_YEAR = 2026;

export interface WrappedLanguage {
  name: string;
  pct: number; // 0-100, share of commit contributions
}

export interface WrappedData {
  login: string;
  name: string | null;
  firstName: string;
  avatarUrl: string;
  year: number;
  contributions: number; // calendar total for the year
  commits: number;
  prs: number;
  reviews: number;
  issues: number;
  activeDays: number;
  longestStreak: number;
  streakStart: string | null; // ISO date
  streakEnd: string | null;
  months: number[]; // 12 totals
  bestMonth: number; // 0-11
  weekdays: number[]; // 7 totals, 0 = Sunday
  bestWeekday: number; // 0-6
  bestDay: { date: string; count: number } | null;
  stars: number; // all-time, own non-fork repos
  topRepo: { name: string; stars: number } | null;
  languages: WrappedLanguage[]; // top 5
  // Last 53 weeks of the year as levels 0-4, for the pixel grid.
  grid: number[];
  /** Contributions per day of the year, Jan 1 first, up to the last day GitHub returned. */
  days: number[];
  /** Top 5 repos by this dev's commits this year. */
  topRepos: { name: string; commits: number }[];
  topPercent: number | null; // e.g. 2 = Top 2% of Git City devs this year
  /** Share of Git City devs with fewer contributions this year (0-99), null when unknown. */
  beatPercent: number | null;
  /** Place among Git City devs on this year's contributions (#1 = most), null when unknown. */
  rank: { n: number; of: number } | null;
  title: PowerTitle;
}

/** The dev's place in Git City (not cached with the GitHub data: it changes on login). */
export interface WrappedCity {
  /** Order in which they first logged in (#1 = first). Null until they log in. */
  resident: { no: number; since: string } | null; // since = ISO time the dev first logged in
  /** Their building's lot, in city units (metres from downtown SF). */
  lot: { x: number; z: number; downtown: boolean } | null;
}

// Building-height titles: the meme badge ("GOD MODE" on git-wrapped).
export interface PowerTitle {
  name: string;
  floors: string; // short flavour under it
}

const TITLES: { min: number; name: string; floors: string }[] = [
  // Thresholds from prod's 2026 spread: p50 160, p90 ~2.1k, p99 ~10.5k.
  { min: 10000, name: "Space Elevator", floors: "taller than the sky" },
  { min: 5000, name: "Megatower", floors: "the skyline is yours" },
  { min: 2000, name: "Skyscraper", floors: "seen from every street" },
  { min: 800, name: "High-Rise", floors: "floors on floors" },
  { min: 300, name: "Tower", floors: "rising steady" },
  { min: 100, name: "Townhouse", floors: "a solid foundation" },
  { min: 1, name: "Shack", floors: "every city starts here" },
  { min: 0, name: "Empty Lot", floors: "room to build" },
];

export function powerTitle(contributions: number): PowerTitle {
  const t = TITLES.find((x) => contributions >= x.min) ?? TITLES[TITLES.length - 1];
  return { name: t.name, floors: t.floors };
}

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const WRAPPED_STYLES = ["bento", "poster", "headline"] as const;
export type WrappedStyle = (typeof WRAPPED_STYLES)[number];

export const WRAPPED_ACCENTS = {
  lime: { main: "#c8e64a", ink: "#0d0d0f", name: "Lime" },
  cream: { main: "#e8dcc8", ink: "#0d0d0f", name: "Cream" },
  sky: { main: "#5ec8f0", ink: "#0d0d0f", name: "Sky" },
  pink: { main: "#f27ab8", ink: "#0d0d0f", name: "Pink" },
  orange: { main: "#f59a3c", ink: "#0d0d0f", name: "Orange" },
} as const;
export type WrappedAccent = keyof typeof WRAPPED_ACCENTS;

export const WRAPPED_FORMATS = {
  card: { w: 1080, h: 1440 }, // 3:4, feed posts (X, IG, LinkedIn)
  story: { w: 1080, h: 1920 }, // 9:16, IG/WhatsApp stories
} as const;
export type WrappedFormat = keyof typeof WRAPPED_FORMATS;

export const SITE = "thegitcity.com/wrapped";

export function compact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace(/\.0$/, "")}M`;
  if (n >= 10_000) return `${(n / 1000).toFixed(n >= 100_000 ? 0 : 1).replace(/\.0$/, "")}K`;
  return n.toLocaleString("en-US");
}

export function normalizeLogin(raw: string): string | null {
  const s = decodeURIComponent(raw).trim().replace(/^@/, "").toLowerCase();
  return /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(s) ? s : null;
}

export function shareText(data: WrappedData): string {
  return `My ${data.year} in code: ${data.contributions.toLocaleString("en-US")} contributions, a ${data.longestStreak}-day streak. ${data.title.name} class. What's yours?`;
}

// ─── The story extras (fetched apart from WrappedData, every field may be missing) ───

/** A commit as the story shows it. `at` keeps the author's own UTC offset (their local time). */
export interface StoryCommit {
  message: string; // first line
  repo: string;
  at: string;
}

export interface WrappedStory {
  /** Year the GitHub account was made. */
  joinedYear: number;
  /** Contributions per year since the account was made, this year last; top = the public repo
   * with the most commits that year. Missing in old caches. */
  years?: { year: number; total: number; top: string | null }[];
  /** Contributions the year before, null when GitHub didn't say. */
  lastYearTotal: number | null;
  /** Contributions to private repos this year (only counts, never names). */
  privateCount: number;
  firstCommit: StoryCommit | null;
  lastCommit: StoryCommit | null;
  /** Public repos the dev created this year, oldest first. alive = pushed in the last 60 days. */
  born: { name: string; createdAt: string; stars: number; alive: boolean }[];
  /** The top 5 repos by commits, each with the month (0-11) it had the most commits of all the dev's
   * repos, outright, and how many months it led; month null when it never led a month the data fully
   * covers. Missing in old caches. */
  ledMonths?: { name: string; month: number | null; led: number }[];
  /** Commits per local hour (0-23) over the sampled commits. */
  hours: number[];
  /** How many commits the sample holds (hours, words, AI and the biggest commit read from it). */
  sampled: number;
  biggest: { message: string; repo: string; additions: number } | null;
  /** Commits in the sample signed by an AI (Co-Authored-By trailers, "Generated with"). */
  ai: { claude: number; codex: number; copilot: number; cursor: number; other: number };
  /** An agent instructions file in one of the dev's top repos (CLAUDE.md, AGENTS.md, .cursorrules). */
  agentFile: string | null;
  /** The most used word in commit titles, if it's a telling one (fix, wip, update...). */
  topWord: { word: string; n: number } | null;
  /** The first PR someone else merged into a repo the dev doesn't own. */
  stranger: { repo: string; stars: number; by: string; byAvatar: string; title: string; at: string } | null;
  /** Public repos owned by someone else that got the dev's commits or PRs (25 + 25 repos read at most). */
  outside: { n: number; repos: { repo: string; name: string; owner: string; ownerAvatar: string; stars: number; commits: number; prs: number }[] } | null;
  /** People who reviewed or merged the dev's PRs; n = how many of those PRs. */
  crew: { n: number; people: { login: string; avatarUrl: string; n: number }[] } | null;
  /** A repo born this year that took off: first star, when it passed 1,000. */
  hit: { repo: string; createdAt: string; stars: number; forks: number; firstStar: { login: string; at: string; avatarUrl?: string } | null; k1At: string | null } | null;
}

/** What the dev did inside Git City this year. Null when they never logged in. */
export interface WrappedGame {
  /** Other buildings they visited. */
  visited: number;
  raids: number;
  raidWins: number;
  /** Times their building was raided. */
  raided: number;
  /** Town floors they broke. */
  floors: number;
  /** Town buildings they brought down. */
  demolished: number;
  /** The last dev who brought theirs down. */
  fellTo: { login: string; avatarUrl: string; at: string } | null;
  /** Devs who visited their building this year. */
  visitors: {
    n: number;
    /** Up to 40 of them, the most loyal first. days = days they came. */
    faces: { login: string; avatarUrl: string; days: number }[];
  };
  /** Git City level now, the level on Jan 1 (from this year's XP log) and the XP earned this year. */
  xp: { level: number; levelJan: number; year: number; total: number };
}

// ─── Head to head ─────────────────────────────────────────────

export const VS_ROWS = [
  { key: "contributions", label: "Contributions", get: (d: WrappedData) => d.contributions, fmt: (n: number) => n.toLocaleString("en-US") },
  { key: "streak", label: "Longest streak", get: (d: WrappedData) => d.longestStreak, fmt: (n: number) => `${n}d` },
  { key: "active", label: "Active days", get: (d: WrappedData) => d.activeDays, fmt: (n: number) => String(n) },
  { key: "stars", label: "Stars", get: (d: WrappedData) => d.stars, fmt: (n: number) => compact(n) },
] as const;

export interface VsResult {
  wins: [number, number];
  /** 0 or 1, null on a tie. */
  winner: 0 | 1 | null;
  headline: string;
}

export function vsResult(a: WrappedData, b: WrappedData): VsResult {
  const wins: [number, number] = [0, 0];
  for (const r of VS_ROWS) {
    const x = r.get(a);
    const y = r.get(b);
    if (x > y) wins[0]++;
    else if (y > x) wins[1]++;
  }
  // Tie on rows: contributions decide.
  let winner: 0 | 1 | null = wins[0] > wins[1] ? 0 : wins[1] > wins[0] ? 1 : null;
  if (winner === null && a.contributions !== b.contributions) winner = a.contributions > b.contributions ? 0 : 1;
  const name = winner === null ? null : winner === 0 ? a.login : b.login;
  return { wins, winner, headline: name ? `@${name} takes it` : "Dead even" };
}
