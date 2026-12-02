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
  topPercent: number | null; // e.g. 2 = Top 2% of Git City devs this year
  title: PowerTitle;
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
