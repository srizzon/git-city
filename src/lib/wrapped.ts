import "server-only";
import { unstable_cache } from "next/cache";
import { getSupabaseAdmin } from "@/lib/supabase";
import { FETCH_TIMEOUT_MS } from "@/lib/github-api";
import { WRAPPED_YEAR, powerTitle, normalizeLogin, type WrappedData } from "@/lib/wrapped-shared";

export * from "@/lib/wrapped-shared";

// Git City Wrapped: one dev's year on GitHub, from one GraphQL call.
// Git stats lead; the building/city part stays secondary.

export class WrappedError extends Error {
  constructor(public code: "not_found" | "organization" | "rate_limit" | "failed", message: string) {
    super(message);
  }
}

interface GqlDay { date: string; contributionCount: number }

async function fetchFromGitHub(login: string): Promise<Omit<WrappedData, "topPercent" | "beatPercent" | "rank">> {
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
            repository { name languages(first: 6, orderBy: { field: SIZE, direction: DESC }) { totalSize edges { size node { name } } } }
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
  const topRepos = (c.commitContributionsByRepository as { contributions: { totalCount: number }; repository: { name: string } }[])
    .map((r) => ({ name: r.repository.name, commits: r.contributions.totalCount }))
    .filter((r) => r.commits > 0)
    .sort((a, b) => b.commits - a.commits)
    .slice(0, 5);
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
    days: days.map((d) => d.contributionCount),
    topRepos,
    title: powerTitle(contributions),
  };
}

// Where this dev stands among Git City devs on this year's contributions:
// topPercent ("Top 6%", only when brag-worthy) and beatPercent ("more than 94%").
type Rank = Pick<WrappedData, "topPercent" | "beatPercent" | "rank">;
const NO_RANK: Rank = { topPercent: null, beatPercent: null, rank: null };
async function rankFor(contributions: number): Promise<Rank> {
  if (contributions <= 0) return NO_RANK;
  const sb = getSupabaseAdmin();
  const [{ count: above }, { count: total }] = await Promise.all([
    sb.from("developers").select("id", { count: "exact", head: true })
      .eq("contributions_cy_year", WRAPPED_YEAR).gt("contributions_cy", contributions),
    sb.from("developers").select("id", { count: "exact", head: true })
      .eq("contributions_cy_year", WRAPPED_YEAR),
  ]);
  if (!total || above == null) return NO_RANK;
  const rank = { n: above + 1, of: total };
  const pct = ((above + 1) / total) * 100;
  const beatPercent = Math.max(0, Math.min(99, Math.floor(100 - pct)));
  if (pct > 50) return { topPercent: null, beatPercent, rank }; // only brag-worthy numbers
  if (pct < 1) return { topPercent: Math.max(0.1, Math.round(pct * 10) / 10), beatPercent, rank };
  return { topPercent: Math.ceil(pct), beatPercent, rank };
}

const cachedWrapped = unstable_cache(
  async (login: string): Promise<WrappedData> => {
    const base = await fetchFromGitHub(login);
    const rank = await rankFor(base.contributions).catch(() => NO_RANK);
    return { ...base, ...rank };
  },
  ["wrapped-v5"],
  { revalidate: 60 * 60 * 6 },
);

export async function getWrapped(rawLogin: string): Promise<WrappedData> {
  const login = normalizeLogin(rawLogin);
  if (!login) throw new WrappedError("not_found", "Not a GitHub username");
  return cachedWrapped(login);
}

