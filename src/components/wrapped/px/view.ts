import type { WrappedCity, WrappedData } from "@/lib/wrapped-shared";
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

const doyOf = (iso: string, year: number) => Math.round((Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) - Date.UTC(year, 0, 1)) / 864e5);
export const dayLabel = (year: number, doy: number) => {
  const d = new Date(Date.UTC(year, 0, 1 + doy));
  return LANG.cur === "pt" ? `${d.getUTCDate()} ${MONTH_SHORT[d.getUTCMonth()]}` : `${MONTH_SHORT[d.getUTCMonth()]} ${d.getUTCDate()}`;
};

export function makeView(d: WrappedData, city: WrappedCity): View {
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
    repos,
    topRepoShare: repoSum ? Math.round((repos[0].n / repoSum) * 100) : 0,
    langs: d.languages.slice(0, 3),
    streak,
    week,
    duel,
    bestDay,
    resident: city.resident && {
      no: city.resident.no,
      since: new Intl.DateTimeFormat(LANG.cur === "pt" ? "pt-BR" : "en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(city.resident.since)),
    },
    lot: city.lot,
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
