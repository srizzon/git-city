import type { StoryCommit, WrappedCity, WrappedData, WrappedGame, WrappedStory } from "@/lib/wrapped-shared";
import { devTypeOf, type DevType } from "@/lib/wrapped-devtype";
import { LANG, MONTH_NAMES, MONTH_SHORT, WD_ONE, WD_PLURAL, WD_SHORT, tr } from "./core";

// Everything the stories and cards read, derived once from the dev's data.

export { WD_ONE, WD_PLURAL, WD_SHORT };

export interface View {
  login: string;
  year: number;
  avatarUrl: string;
  total: number;
  months: number[];
  bestMonth: number;
  /** Month with the second most contributions. */
  runnerUpMonth: number;
  /** Contributions per day of the year (Jan 1 first). */
  counts: number[];
  /** Levels 0-4 per day, for graph squares. */
  levels: number[];
  /** Day of week of Jan 1 with Monday = 0. */
  jan1Mon: number;
  activeDays: number;
  /** "More than X% of the devs in Git City", null when unknown. */
  beatPercent: number | null;
  /** "Top X%" of Git City devs on contributions, only when 50 or better. */
  topPercent: number | null;
  /** Place among Git City devs on contributions (#1 = most). */
  rank: { n: number; of: number } | null;
  repos: { name: string; n: number }[];
  /** Share of the top 5 repos' commits that went to #1 (0-100). */
  topRepoShare: number;
  langs: { name: string; pct: number }[];
  streak: { n: number; from: number; to: number } | null;
  /** Totals Mon..Sun. */
  week: number[];
  /** The two busiest weekdays (Mon = 0) and how many times the lead flipped between them. */
  duel: { a: number; b: number; flips: number } | null;
  bestDay: { doy: number; label: string; count: number } | null;
  resident: { no: number; since: string } | null;
  lot: { x: number; z: number; downtown: boolean } | null;
  /** How many devs unwrapped this year so far, and the latest faces (not this dev's). */
  proof: Proof;
  /** The story extras, null until they load (or when GitHub had none). */
  x: Extras | null;
  /** One summary per card slot. */
  sum: {
    bestMonth: string;
    topRepo: string;
    language: string;
    streak: string;
    codingDay: string;
    codingDayOne: string;
    activeDays: string;
  };
}

/** A commit with its date and local time ready to print. */
export interface CommitView {
  message: string;
  repo: string;
  date: string; // "Jan 9" / "9 jan"
  time: string; // "16:35"
  /** Day of the year (Jan 1 = 0) in the author's clock. */
  doy: number;
}

export interface Extras {
  first: CommitView | null;
  last: CommitView | null;
  /** Which year on GitHub this is (1 = joined this year). */
  ghYear: number;
  lastYear: number | null;
  born: { name: string; month: number; alive: boolean }[];
  /** Top public repos: the month each was the dev's #1 (null = never), and how many months it led. */
  led: { name: string; month: number | null; led: number }[];
  /** Commits per local hour, null when the hours are unknown. */
  hours: number[] | null;
  priv: number;
  ai: { claude: number; others: number; file: string | null };
  /** How many commits the hours, AI and biggest-commit facts were read from. */
  sampled: number;
  biggest: { message: string; repo: string; additions: number } | null;
  stranger: WrappedStory["stranger"];
  outside: WrappedStory["outside"];
  crew: WrappedStory["crew"];
  years: NonNullable<WrappedStory["years"]>;
  hit: (Omit<NonNullable<WrappedStory["hit"]>, "createdAt" | "k1At" | "firstStar"> & { born: string; firstStar: { login: string; date: string; avatar: string | null } | null; k1: string | null; k1Days: number | null; ageDays: number; firstDays: number | null }) | null;
  game: WrappedGame | null;
  type: DevType;
  /** The most used telling word in commit titles (fix, wip, update...). */
  topWord: { word: string; n: number } | null;
}

function commitView(c: StoryCommit | null): CommitView | null {
  if (!c) return null;
  // The time as the author's clock showed it: read straight from the ISO string.
  const m = +c.at.slice(5, 7) - 1, day = +c.at.slice(8, 10);
  return {
    message: c.message,
    repo: c.repo,
    date: LANG.cur === "pt" ? `${day} ${MONTH_SHORT[m]}` : `${MONTH_SHORT[m]} ${day}`,
    time: c.at.slice(11, 16),
    doy: doyOf(c.at, +c.at.slice(0, 4)),
  };
}

const dateLabel = (iso: string) => {
  const m = +iso.slice(5, 7) - 1, day = +iso.slice(8, 10);
  return LANG.cur === "pt" ? `${day} ${MONTH_SHORT[m]}` : `${MONTH_SHORT[m]} ${day}`;
};

export function makeExtras(d: WrappedData, s: WrappedStory | null, g: WrappedGame | null): Extras | null {
  if (!s && !g) return null;
  const type = devTypeOf(d, s, g);
  return {
    first: commitView(s?.firstCommit ?? null),
    last: commitView(s?.lastCommit ?? null),
    ghYear: s ? d.year - s.joinedYear + 1 : 0,
    lastYear: s?.lastYearTotal ?? null,
    born: (s?.born ?? []).map((r) => ({ name: r.name, month: +r.createdAt.slice(5, 7) - 1, alive: r.alive })),
    led: s?.ledMonths ?? [],
    hours: s && s.hours.length === 24 && s.hours.some((h) => h > 0) ? s.hours : null,
    priv: s?.privateCount ?? 0,
    sampled: s?.sampled ?? 0,
    ai: { claude: s?.ai.claude ?? 0, others: s ? s.ai.codex + s.ai.copilot + s.ai.cursor + s.ai.other : 0, file: s?.agentFile ?? null },
    biggest: s?.biggest ?? null,
    stranger: s?.stranger ?? null,
    outside: s?.outside ?? null,
    crew: s?.crew ?? null,
    years: s?.years ?? [],
    hit: s?.hit
      ? {
          repo: s.hit.repo,
          stars: s.hit.stars,
          forks: s.hit.forks,
          born: dateLabel(s.hit.createdAt),
          firstStar: s.hit.firstStar ? { login: s.hit.firstStar.login, date: dateLabel(s.hit.firstStar.at), avatar: s.hit.firstStar.avatarUrl ?? null } : null,
          k1: s.hit.k1At ? dateLabel(s.hit.k1At) : null,
          // Days from the repo's creation to its 1,000th star.
          k1Days: s.hit.k1At ? Math.max(1, Math.round((Date.parse(s.hit.k1At) - Date.parse(s.hit.createdAt)) / 864e5)) : null,
          // Days from its creation to today and to its first star (the share cards' star chart).
          ageDays: Math.max(1, Math.round((Date.now() - Date.parse(s.hit.createdAt)) / 864e5)),
          firstDays: s.hit.firstStar ? Math.max(0, Math.round((Date.parse(s.hit.firstStar.at) - Date.parse(s.hit.createdAt)) / 864e5)) : null,
        }
      : null,
    game: g,
    type: { ...type },
    topWord: s?.topWord ?? null,
  };
}

const doyOf = (iso: string, year: number) => Math.round((Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) - Date.UTC(year, 0, 1)) / 864e5);
export const dayLabel = (year: number, doy: number) => {
  const d = new Date(Date.UTC(year, 0, 1 + doy));
  return LANG.cur === "pt" ? `${d.getUTCDate()} ${MONTH_SHORT[d.getUTCMonth()]}` : `${MONTH_SHORT[d.getUTCMonth()]} ${d.getUTCDate()}`;
};

export interface Proof {
  total: number;
  faces: string[];
}

export function makeView(d: WrappedData, city: WrappedCity, s: WrappedStory | null = null, g: WrappedGame | null = null, proof: Proof = { total: 0, faces: [] }): View {
  const months = d.months;
  const order = months.map((m, i) => [m, i]).sort((a, b) => b[0] - a[0]);
  const jan1Sun = new Date(Date.UTC(d.year, 0, 1)).getUTCDay();
  const jan1Mon = (jan1Sun + 6) % 7;
  const week = [1, 2, 3, 4, 5, 6, 0].map((i) => d.weekdays[i] ?? 0);

  // The weekday duel: the top two, and how often the running lead changed hands.
  let duel: View["duel"] = null;
  const wOrder = week.map((v, i) => [v, i]).sort((x, y) => y[0] - x[0]);
  if (wOrder[0][0] > 0) {
    const a = wOrder[0][1], b = wOrder[1][1];
    let ca = 0, cb = 0, lead = 0, flips = 0;
    d.days.forEach((n, doy) => {
      const wd = (jan1Mon + doy) % 7;
      if (wd === a) ca += n;
      else if (wd === b) cb += n;
      else return;
      const now = ca > cb ? 1 : cb > ca ? -1 : 0;
      if (now && lead && now !== lead) flips++;
      if (now) lead = now;
    });
    duel = { a, b, flips };
  }

  const repos = d.topRepos.map((r) => ({ name: r.name, n: r.commits }));
  const repoSum = repos.reduce((s, r) => s + r.n, 0);
  const streak = d.longestStreak > 0 && d.streakStart && d.streakEnd ? { n: d.longestStreak, from: doyOf(d.streakStart, d.year), to: doyOf(d.streakEnd, d.year) } : null;
  const bestDay = d.bestDay ? { doy: doyOf(d.bestDay.date, d.year), label: dayLabel(d.year, doyOf(d.bestDay.date, d.year)), count: d.bestDay.count } : null;
  const bw = d.bestWeekday; // 0 = Sunday
  const bwMon = (bw + 6) % 7;

  return {
    login: d.login,
    year: d.year,
    avatarUrl: d.avatarUrl,
    total: d.contributions,
    months,
    bestMonth: order[0][1],
    runnerUpMonth: order[1][1],
    counts: d.days,
    levels: d.grid,
    jan1Mon,
    activeDays: d.activeDays,
    beatPercent: d.beatPercent,
    topPercent: d.topPercent,
    rank: d.rank ?? null,
    repos,
    topRepoShare: repoSum ? Math.round((repos[0].n / repoSum) * 100) : 0,
    langs: d.languages.slice(0, 3),
    streak,
    week,
    duel,
    bestDay,
    proof,
    resident: city.resident && {
      no: city.resident.no,
      since: new Intl.DateTimeFormat(LANG.cur === "pt" ? "pt-BR" : "en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(city.resident.since)),
    },
    lot: city.lot,
    x: makeExtras(d, s, g),
    sum: {
      bestMonth: d.contributions ? MONTH_NAMES[order[0][1]] : "—",
      topRepo: repos[0]?.name ?? "—",
      language: d.languages[0]?.name ?? "—",
      streak: `${d.longestStreak} ${d.longestStreak === 1 ? tr("day", "dia") : tr("days", "dias")}`,
      codingDay: d.contributions ? WD_PLURAL[bwMon] : "—",
      codingDayOne: d.contributions ? WD_ONE[bwMon] : "—",
      activeDays: String(d.activeDays),
    },
  };
}
