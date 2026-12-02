import type { StoryCommit, WrappedStory } from "@/lib/wrapped-shared";

// The story extras from GitHub: the first and last commit of the year, the repos born in it,
// the hours, the biggest commit, the AI signatures, the stranger who merged a PR, the repo that
// took off. Two GraphQL calls (plus two REST calls for a hit repo's stars). Kept apart from
// wrapped.ts and free of server-only so a script can run it.

const GQL = "https://api.github.com/graphql";
const TIMEOUT = 20_000;

const AI: [keyof WrappedStory["ai"], RegExp][] = [
  ["claude", /co-authored-by:\s*claude|generated with \[?claude|claude\.(?:ai|com)\/(?:code|claude-code)/i],
  ["codex", /co-authored-by:[^\n]*codex|chatgpt\.com\/codex|codex-agent/i],
  ["copilot", /co-authored-by:\s*copilot/i],
  ["cursor", /co-authored-by:\s*cursor|cursoragent@cursor\.com/i],
  ["other", /co-authored-by:\s*(?:gemini|devin|aider|jules|google-labs-jules|windsurf|lovable|bolt|v0)\b/i],
];

// Words that say something about how the dev commits; anything else is just the work.
const TELLING = ["fix", "wip", "update", "typo", "test", "oops", "revert", "temp", "final", "again", "asdf", "stuff", "changes", "minor", "hotfix"];

async function gql<T>(token: string, query: string, variables: Record<string, unknown>): Promise<T> {
  const res = await fetch(GQL, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (!res.ok) throw new Error(`GitHub ${res.status}`);
  const json = await res.json();
  if (!json.data) throw new Error(json.errors?.[0]?.message ?? "GitHub returned nothing");
  return json.data as T;
}

interface RepoRef {
  name: string;
  nameWithOwner: string;
  isPrivate: boolean;
  owner: { login: string };
}
interface Q1 {
  user: {
    id: string;
    login: string;
    createdAt: string;
    last: { contributionCalendar: { totalContributions: number } } | null;
    c: {
      restrictedContributionsCount: number;
      repositoryContributions: { nodes: { repository: RepoRef & { isFork: boolean; createdAt: string; pushedAt: string | null; stargazerCount: number; forkCount: number } }[] };
      pullRequestContributionsByRepository: {
        repository: RepoRef & { stargazerCount: number };
        contributions: { nodes: { occurredAt: string; pullRequest: { title: string; merged: boolean; mergedBy: { login: string; avatarUrl: string } | null } }[] };
      }[];
      commitContributionsByRepository: {
        contributions: { totalCount: number };
        first: { nodes: { occurredAt: string }[] };
        last: { nodes: { occurredAt: string }[] };
        repository: RepoRef & { cl: { id: string } | null; ag: { id: string } | null; cr: { id: string } | null };
      }[];
    };
  } | null;
}

interface HistNode {
  oid: string;
  message: string;
  authoredDate: string;
  additions?: number;
  parents: { totalCount: number };
}
type Hist = { defaultBranchRef: { target: { history: { nodes: HistNode[] } } | null } | null } | null;

const firstLine = (m: string) => m.split("\n")[0].trim();
const dayOf = (iso: string) => iso.slice(0, 10);
const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 864e5).toISOString();

export async function fetchWrappedStory(login: string, year: number, token: string): Promise<WrappedStory> {
  const from = `${year}-01-01T00:00:00Z`, to = `${year}-12-31T23:59:59Z`;
  const q1 = await gql<Q1>(
    token,
    `query($login: String!) {
      user(login: $login) {
        id login createdAt
        last: contributionsCollection(from: "${year - 1}-01-01T00:00:00Z", to: "${year - 1}-12-31T23:59:59Z") { contributionCalendar { totalContributions } }
        c: contributionsCollection(from: "${from}", to: "${to}") {
          restrictedContributionsCount
          repositoryContributions(first: 100) {
            nodes { repository { name nameWithOwner isPrivate isFork owner { login } createdAt pushedAt stargazerCount forkCount } }
          }
          pullRequestContributionsByRepository(maxRepositories: 25) {
            repository { name nameWithOwner isPrivate owner { login } stargazerCount }
            contributions(first: 20, orderBy: { direction: ASC }) {
              nodes { occurredAt pullRequest { title merged mergedBy { login avatarUrl(size: 200) } } }
            }
          }
          commitContributionsByRepository(maxRepositories: 25) {
            contributions { totalCount }
            first: contributions(first: 1, orderBy: { field: OCCURRED_AT, direction: ASC }) { nodes { occurredAt } }
            last: contributions(first: 1, orderBy: { field: OCCURRED_AT, direction: DESC }) { nodes { occurredAt } }
            repository {
              name nameWithOwner isPrivate owner { login }
              cl: object(expression: "HEAD:CLAUDE.md") { id }
              ag: object(expression: "HEAD:AGENTS.md") { id }
              cr: object(expression: "HEAD:.cursorrules") { id }
            }
          }
        }
      }
    }`,
    { login },
  );
  const u = q1.user;
  if (!u) throw new Error("No GitHub user");
  const me = u.login.toLowerCase();
  const c = u.c;

  // Repos born this year (public, not forks), oldest first.
  const now = Date.now();
  // Repos the token can't see come back null.
  const bornRaw = c.repositoryContributions.nodes
    .map((n) => n?.repository)
    .filter((r): r is NonNullable<typeof r> => !!r)
    .filter((r) => !r.isFork && !r.isPrivate && r.createdAt.startsWith(String(year)))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const born = bornRaw.map((r) => ({
    name: r.name,
    createdAt: r.createdAt,
    stars: r.stargazerCount,
    alive: !!r.pushedAt && now - Date.parse(r.pushedAt) < 60 * 864e5,
  }));

  // The stranger's yes: a PR merged by someone else into a repo the dev doesn't own. The biggest repo wins.
  let stranger: WrappedStory["stranger"] = null;
  for (const p of c.pullRequestContributionsByRepository) {
    if (!p?.repository || p.repository.isPrivate || p.repository.owner.login.toLowerCase() === me) continue;
    const hit = p.contributions.nodes.find((n) => n?.pullRequest?.merged && n.pullRequest.mergedBy && n.pullRequest.mergedBy.login.toLowerCase() !== me);
    if (!hit || !hit.pullRequest.mergedBy) continue;
    if (stranger && stranger.stars >= p.repository.stargazerCount) continue;
    stranger = {
      repo: p.repository.nameWithOwner,
      stars: p.repository.stargazerCount,
      by: hit.pullRequest.mergedBy.login,
      byAvatar: hit.pullRequest.mergedBy.avatarUrl,
      title: hit.pullRequest.title,
      at: hit.occurredAt,
    };
  }

  // Commits: the top 3 public repos' history, plus the repos holding the first and last commit days.
  const pub = c.commitContributionsByRepository.filter((r) => r?.repository && !r.repository.isPrivate);
  const agent = pub.slice(0, 5).find((r) => r.repository.cl || r.repository.ag || r.repository.cr)?.repository;
  const agentFile = agent ? (agent.cl ? "CLAUDE.md" : agent.ag ? "AGENTS.md" : ".cursorrules") : null;
  const byFirst = [...pub].filter((r) => r.first.nodes[0]).sort((a, b) => a.first.nodes[0].occurredAt.localeCompare(b.first.nodes[0].occurredAt))[0];
  const byLast = [...pub].filter((r) => r.last.nodes[0]).sort((a, b) => b.last.nodes[0].occurredAt.localeCompare(a.last.nodes[0].occurredAt))[0];

  const parts: string[] = [];
  const own = (r: RepoRef) => `owner: ${JSON.stringify(r.owner.login)}, name: ${JSON.stringify(r.name)}`;
  const histField = `defaultBranchRef { target { ... on Commit { history(first: $N, author: { id: $id }, since: $S, until: $U) { nodes { oid message authoredDate $ADD parents { totalCount } } } } } }`;
  const body = (alias: string, r: RepoRef, n: number, since: string, until: string) =>
    `${alias}: repository(${own(r)}) { ${histField.replace("$N", String(n)).replace("$S", JSON.stringify(since)).replace("$U", JSON.stringify(until))} }`;
  pub.slice(0, 3).forEach((r, i) => parts.push(body(`t${i}`, r.repository, 60, from, to)));
  if (byFirst) {
    const d = dayOf(byFirst.first.nodes[0].occurredAt);
    parts.push(body("f", byFirst.repository, 50, addDays(d, -1) < from ? from : addDays(d, -1), addDays(d, 2)));
  }
  if (byLast) {
    const d = dayOf(byLast.last.nodes[0].occurredAt);
    parts.push(body("l", byLast.repository, 10, addDays(d, -1), to));
  }

  const commits = new Map<string, HistNode & { repo: string }>();
  const firsts: (HistNode & { repo: string })[] = [];
  const lasts: (HistNode & { repo: string })[] = [];
  if (parts.length) {
    const repoOf: Record<string, string> = {};
    pub.slice(0, 3).forEach((r, i) => (repoOf[`t${i}`] = r.repository.name));
    if (byFirst) repoOf.f = byFirst.repository.name;
    if (byLast) repoOf.l = byLast.repository.name;
    try {
      // Line counts make GitHub time out on big histories (502): ask again without them.
      const run = (add: boolean) => gql<Record<string, Hist>>(token, `query($id: ID!) { ${parts.join("\n").replaceAll("$ADD", add ? "additions" : "")} }`, { id: u.id });
      const q2 = await run(true).catch(() => run(false));
      for (const [alias, h] of Object.entries(q2)) {
        const nodes = h?.defaultBranchRef?.target?.history.nodes ?? [];
        for (const n of nodes) {
          // Only commits made this year in the author's own clock.
          if (!n.authoredDate.startsWith(String(year))) continue;
          const row = { ...n, repo: repoOf[alias] };
          if (alias === "f") firsts.push(row);
          else if (alias === "l") lasts.push(row);
          if (alias.startsWith("t")) commits.set(n.oid, row);
        }
      }
    } catch (err) {
      // The extras are optional: a failed history leaves the commit stories out.
      console.error("wrapped story: history failed", login, err instanceof Error ? err.message : err);
    }
  }

  const sample = [...commits.values()].filter((n) => n.parents.totalCount < 2);
  const ai: WrappedStory["ai"] = { claude: 0, codex: 0, copilot: 0, cursor: 0, other: 0 };
  const words = new Map<string, number>();
  let biggest: WrappedStory["biggest"] = null;
  for (const n of sample) {
    const tag = AI.find(([, re]) => re.test(n.message));
    if (tag) ai[tag[0]]++;
    for (const w of new Set(firstLine(n.message).toLowerCase().match(/[a-z]+/g) ?? [])) words.set(w, (words.get(w) ?? 0) + 1);
    if (n.additions != null && (!biggest || n.additions > biggest.additions)) biggest = { message: firstLine(n.message), repo: n.repo, additions: n.additions };
  }
  const tw = TELLING.map((w) => ({ word: w, n: words.get(w) ?? 0 })).sort((a, b) => b.n - a.n)[0];
  const topWord = tw && tw.n >= 5 && tw.n / Math.max(1, sample.length) >= 0.15 ? tw : null;

  const pick = (rows: (HistNode & { repo: string })[], dir: 1 | -1): StoryCommit | null => {
    const all = [...rows, ...sample].filter((n) => n.parents.totalCount < 2);
    if (!all.length) return null;
    // Compare instants, not local strings.
    const n = all.sort((a, b) => dir * (Date.parse(a.authoredDate) - Date.parse(b.authoredDate)))[0];
    return { message: firstLine(n.message), repo: n.repo, at: n.authoredDate };
  };

  // A repo born this year that took off: its first star and the day it passed 1,000.
  let hit: WrappedStory["hit"] = null;
  const top = bornRaw.filter((r) => r.owner.login.toLowerCase() === me).sort((a, b) => b.stargazerCount - a.stargazerCount)[0];
  if (top && top.stargazerCount >= 50) {
    const star = async (n: number) => {
      try {
        const r = await fetch(`https://api.github.com/repos/${top.nameWithOwner}/stargazers?per_page=1&page=${n}`, {
          headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github.star+json" },
          signal: AbortSignal.timeout(TIMEOUT),
        });
        if (!r.ok) return null;
        const j = (await r.json()) as { starred_at: string; user: { login: string } }[];
        return j[0] ? { login: j[0].user.login, at: j[0].starred_at } : null;
      } catch {
        return null;
      }
    };
    const [first, k1] = await Promise.all([star(1), top.stargazerCount >= 1000 ? star(1000) : Promise.resolve(null)]);
    hit = { repo: top.name, createdAt: top.createdAt, stars: top.stargazerCount, forks: top.forkCount, firstStar: first, k1At: k1?.at ?? null };
  }

  // GraphQL gives UTC only; commit search keeps each commit's own offset. One search call
  // gives the exact first commit of the year and the dev's usual offset for the hours.
  const found = await searchCommits(login, year, token);
  const offset = usualOffset(found);
  const hours = new Array(24).fill(0);
  if (offset != null) for (const n of sample) hours[(new Date(Date.parse(n.authoredDate) + offset * 60e3).getUTCHours())]++;
  const toLocal = (cm: StoryCommit | null): StoryCommit | null => (cm && offset != null ? { ...cm, at: localIso(cm.at, offset) } : cm);
  const searchedFirst = found?.[0] ?? null;
  const gqlFirst = pick(firsts, 1);
  const firstCommit = searchedFirst && (!gqlFirst || Date.parse(searchedFirst.at) <= Date.parse(gqlFirst.at)) ? searchedFirst : toLocal(gqlFirst);

  return {
    joinedYear: +u.createdAt.slice(0, 4),
    lastYearTotal: u.last?.contributionCalendar.totalContributions ?? null,
    privateCount: c.restrictedContributionsCount,
    firstCommit,
    lastCommit: toLocal(pick(lasts, -1)),
    born,
    hours: offset == null ? [] : hours,
    sampled: sample.length,
    biggest,
    ai,
    agentFile,
    topWord,
    stranger,
    hit,
  };
}

/** The dev's commits of the year, oldest first, with their local time. Null when search is busy. */
async function searchCommits(login: string, year: number, token: string): Promise<StoryCommit[] | null> {
  try {
    const q = encodeURIComponent(`author:${login} author-date:${year}-01-01..${year}-12-31`);
    const r = await fetch(`https://api.github.com/search/commits?q=${q}&sort=author-date&order=asc&per_page=100`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" },
      signal: AbortSignal.timeout(TIMEOUT),
    });
    if (!r.ok) return null;
    const j = (await r.json()) as { items?: { commit: { message: string; author: { date: string } }; repository: { name: string; private?: boolean } }[] };
    return (j.items ?? [])
      .filter((i) => !i.repository.private && i.commit.author.date.startsWith(String(year)))
      .map((i) => ({ message: firstLine(i.commit.message), repo: i.repository.name, at: i.commit.author.date.replace(".000", "") }));
  } catch {
    return null;
  }
}

/** The most common UTC offset in minutes, read from "...-03:00" suffixes. */
function usualOffset(rows: StoryCommit[] | null): number | null {
  if (!rows?.length) return null;
  const count = new Map<number, number>();
  for (const r of rows) {
    const m = r.at.match(/([+-])(\d\d):(\d\d)$/);
    const off = m ? (m[1] === "-" ? -1 : 1) * (+m[2] * 60 + +m[3]) : 0;
    count.set(off, (count.get(off) ?? 0) + 1);
  }
  return [...count.entries()].sort((a, b) => b[1] - a[1])[0][0];
}

/** A UTC instant written in the given offset, e.g. 2026-11-26T22:10:30-03:00. */
function localIso(utc: string, offset: number): string {
  const d = new Date(Date.parse(utc) + offset * 60e3).toISOString().slice(0, 19);
  const a = Math.abs(offset);
  return `${d}${offset < 0 ? "-" : "+"}${String(Math.floor(a / 60)).padStart(2, "0")}:${String(a % 60).padStart(2, "0")}`;
}
