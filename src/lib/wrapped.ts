import "server-only";
import { unstable_cache } from "next/cache";
import { getSupabaseAdmin } from "@/lib/supabase";
import { FETCH_TIMEOUT_MS } from "@/lib/github-api";

// Git City Wrapped: one dev's year on GitHub, from one GraphQL call.
// Git stats lead; the building/city part stays secondary.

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

export class WrappedError extends Error {
  constructor(public code: "not_found" | "organization" | "rate_limit" | "failed", message: string) {
    super(message);
  }
}

interface GqlDay { date: string; contributionCount: number }

async function fetchFromGitHub(login: string): Promise<Omit<WrappedData, "topPercent">> {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new WrappedError("failed", "GitHub token missing");
  const y = WRAPPED_YEAR;
  const query = `
    query($login: String!) {
      user(login: $login) {
        login
        name
        avatarUrl(size: 400)
        c: contributionsCollection(from: "${y}-01-01T00:00:00Z", to: "${y}-12-31T23:59:59Z") {
          totalCommitContributions
          restrictedContributionsCount
          totalPullRequestContributions
          totalPullRequestReviewContributions
          totalIssueContributions
          contributionCalendar {
            totalContributions
            weeks { contributionDays { date contributionCount } }
          }
          commitContributionsByRepository(maxRepositories: 100) {
            contributions { totalCount }
            repository { languages(first: 6, orderBy: { field: SIZE, direction: DESC }) { totalSize edges { size node { name } } } }
          }
        }
        repositories(first: 100, ownerAffiliations: OWNER, isFork: false, orderBy: { field: STARGAZERS, direction: DESC }) {
          nodes { name stargazerCount }
        }
      }
    }
  `;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { login } }),
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (res.status === 403 || res.status === 429) throw new WrappedError("rate_limit", "GitHub is busy, try again in a minute");
  if (!res.ok) throw new WrappedError("failed", `GitHub error ${res.status}`);
  const json = await res.json();
  const u = json?.data?.user;
  if (!u) {
    const type = json?.errors?.[0]?.type;
    if (type === "NOT_FOUND") throw new WrappedError("not_found", "No GitHub user with that name");
    throw new WrappedError("failed", "GitHub returned no user");
  }

  const c = u.c;
  const days: GqlDay[] = (c.contributionCalendar.weeks as { contributionDays: GqlDay[] }[])
    .flatMap((w) => w.contributionDays)
    .filter((d) => d.date.startsWith(String(y)));

  const months = new Array(12).fill(0);
  const weekdays = new Array(7).fill(0);
  let activeDays = 0;
  let best: GqlDay | null = null;
  let run = 0;
  let runStart: string | null = null;
  let longest = 0;
  let longestStart: string | null = null;
  let longestEnd: string | null = null;
  for (const d of days) {
    const dt = new Date(`${d.date}T00:00:00Z`);
    months[dt.getUTCMonth()] += d.contributionCount;
    weekdays[dt.getUTCDay()] += d.contributionCount;
    if (d.contributionCount > 0) {
      activeDays++;
      if (!best || d.contributionCount > best.contributionCount) best = d;
      if (run === 0) runStart = d.date;
      run++;
      if (run > longest) {
        longest = run;
        longestStart = runStart;
        longestEnd = d.date;
      }
    } else {
      run = 0;
    }
  }

  // Pixel grid: levels by quartile of the dev's own non-zero days.
  const nonZero = days.map((d) => d.contributionCount).filter((n) => n > 0).sort((a, b) => a - b);
  const q = (p: number) => nonZero[Math.floor((nonZero.length - 1) * p)] ?? 1;
  const [q1, q2, q3] = [q(0.25), q(0.5), q(0.75)];
  const grid = days.map((d) => {
    const n = d.contributionCount;
    if (n === 0) return 0;
    if (n <= q1) return 1;
    if (n <= q2) return 2;
    if (n <= q3) return 3;
    return 4;
  });

  const langTotals = new Map<string, number>();
  // Each repo's language mix, weighted by this dev's commits to it.
  type RepoLangs = { totalSize: number; edges: { size: number; node: { name: string } }[] };
  for (const r of c.commitContributionsByRepository as { contributions: { totalCount: number }; repository: { languages: RepoLangs | null } }[]) {
    const langs = r.repository.languages;
    if (!langs?.totalSize) continue;
    for (const e of langs.edges) {
      const share = (e.size / langs.totalSize) * r.contributions.totalCount;
      langTotals.set(e.node.name, (langTotals.get(e.node.name) ?? 0) + share);
    }
  }
  const langSum = [...langTotals.values()].reduce((a, b) => a + b, 0);
  const languages = [...langTotals.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, n]) => ({ name, pct: langSum ? Math.round((n / langSum) * 100) : 0 }))
    .filter((l) => l.pct >= 1);

  const repos = u.repositories.nodes as { name: string; stargazerCount: number }[];
  const stars = repos.reduce((s, r) => s + r.stargazerCount, 0);
  const topRepo = repos[0] && repos[0].stargazerCount > 0 ? { name: repos[0].name, stars: repos[0].stargazerCount } : null;

  const contributions = c.contributionCalendar.totalContributions as number;
  const name = (u.name as string | null)?.trim() || null;
  return {
    login: u.login,
    name,
    firstName: (name ?? u.login).split(/\s+/)[0],
    avatarUrl: u.avatarUrl,
    year: y,
    contributions,
    commits: (c.totalCommitContributions as number) + (c.restrictedContributionsCount as number),
    prs: c.totalPullRequestContributions,
    reviews: c.totalPullRequestReviewContributions,
    issues: c.totalIssueContributions,
    activeDays,
    longestStreak: longest,
    streakStart: longestStart,
    streakEnd: longestEnd,
    months,
    bestMonth: months.indexOf(Math.max(...months)),
    weekdays,
    bestWeekday: weekdays.indexOf(Math.max(...weekdays)),
    bestDay: best ? { date: best.date, count: best.contributionCount } : null,
    stars,
    topRepo,
    languages,
    grid,
    title: powerTitle(contributions),
  };
}

// Share of Git City devs this dev beats on this year's contributions.
async function topPercentFor(contributions: number): Promise<number | null> {
  if (contributions <= 0) return null;
  const sb = getSupabaseAdmin();
  const [{ count: above }, { count: total }] = await Promise.all([
    sb.from("developers").select("id", { count: "exact", head: true })
      .eq("contributions_cy_year", WRAPPED_YEAR).gt("contributions_cy", contributions),
    sb.from("developers").select("id", { count: "exact", head: true })
      .eq("contributions_cy_year", WRAPPED_YEAR),
  ]);
  if (!total || above == null) return null;
  const pct = ((above + 1) / total) * 100;
  if (pct > 50) return null; // only brag-worthy numbers
  if (pct < 1) return Math.max(0.1, Math.round(pct * 10) / 10);
  return Math.ceil(pct);
}

const cachedWrapped = unstable_cache(
  async (login: string): Promise<WrappedData> => {
    const base = await fetchFromGitHub(login);
    const topPercent = await topPercentFor(base.contributions).catch(() => null);
    return { ...base, topPercent };
  },
  ["wrapped-v3"],
  { revalidate: 60 * 60 * 6 },
);

export function normalizeLogin(raw: string): string | null {
  const s = decodeURIComponent(raw).trim().replace(/^@/, "").toLowerCase();
  return /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(s) ? s : null;
}

export async function getWrapped(rawLogin: string): Promise<WrappedData> {
  const login = normalizeLogin(rawLogin);
  if (!login) throw new WrappedError("not_found", "Not a GitHub username");
  return cachedWrapped(login);
}

export function compact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace(/\.0$/, "")}M`;
  if (n >= 10_000) return `${(n / 1000).toFixed(n >= 100_000 ? 0 : 1).replace(/\.0$/, "")}K`;
  return n.toLocaleString("en-US");
}
