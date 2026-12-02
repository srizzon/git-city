import type { WrappedData, WrappedGame, WrappedStory } from "@/lib/wrapped-shared";

// "What dev you were this year": the first type whose rule the dev's real numbers meet, in the
// order below (rarest and funniest first). Every joke carries the number that proves it.
// Copy is a draft for Sam's review.

export interface DevType {
  id: string;
  name: { en: string; pt: string };
  line: { en: string; pt: string };
}

type Rule = (d: WrappedData, s: WrappedStory | null, g: WrappedGame | null) => DevType | null;

const n = (x: number, l: "en" | "pt") => x.toLocaleString(l === "pt" ? "pt-BR" : "en-US");
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const t = (id: string, en: string, pt: string, lineEn: string, linePt: string): DevType => ({ id, name: { en, pt }, line: { en: lineEn, pt: linePt } });

const RULES: Rule[] = [
  // Claude signed a fifth of the commits.
  (_d, s) => {
    const c = s?.ai.claude ?? 0;
    if (!s || c < 5 || c / s.sampled < 0.2) return null;
    return t("claude", "Claude's Co-founder", "Sócio do Claude",
      `Claude signed ${c} of your commits. Ask for equity.`,
      `O Claude assinou ${c} dos seus commits. Pede participação.`);
  },
  // Any other AI signed a fifth.
  (_d, s) => {
    if (!s) return null;
    const other = s.ai.codex + s.ai.copilot + s.ai.cursor + s.ai.other;
    if (other < 5 || other / s.sampled < 0.2) return null;
    return t("ai", "Prompt Engineer", "Engenheiro de Prompt",
      `An AI co-signed ${other} of your commits. You did the vibes.`,
      `Uma IA assinou ${other} dos seus commits. Você entrou com a vibe.`);
  },
  // 30%+ of commits between midnight and 5am, their own clock.
  (_d, s) => {
    const h = s?.hours ?? [];
    const all = sum(h);
    const night = sum(h.slice(0, 5));
    if (all < 20 || night / all < 0.3) return null;
    return t("night", "The Night Shift", "Turno da Madrugada",
      `${pct(night, all)}% of your commits after midnight. Your bugs never sleep either.`,
      `${pct(night, all)}% dos seus commits depois da meia-noite. Seus bugs também não dormem.`);
  },
  // Brought town buildings down.
  (_d, _s, g) => {
    if (!g || g.demolished < 3) return null;
    return t("wrecker", "The Wrecking Ball", "A Bola de Demolição",
      `${g.demolished} buildings down in Git City. Nobody's insurance covers you.`,
      `${g.demolished} prédios derrubados na Git City. Nenhum seguro te cobre.`);
  },
  // Started many repos, kept few.
  (_d, s) => {
    const b = s?.born ?? [];
    const alive = b.filter((r) => r.alive).length;
    if (b.length < 6 || alive > b.length / 3) return null;
    return t("collector", "Project Collector", "Colecionador de Projetos",
      `${b.length} repos started. ${alive} still ${alive === 1 ? "breathes" : "breathing"}.`,
      `${b.length} repos começados. ${alive} ainda ${alive === 1 ? "respira" : "respiram"}.`);
  },
  // "fix" all over the commit titles.
  (_d, s) => {
    const w = s?.topWord;
    if (!w || w.word !== "fix") return null;
    return t("fix", "Fix, Fix, Fix", "Fix, Fix, Fix",
      `You wrote "fix" ${w.n} times. Still broken.`,
      `Você escreveu "fix" ${w.n} vezes. Continua quebrado.`);
  },
  // "update" or "wip" all over the commit titles.
  (_d, s) => {
    const w = s?.topWord;
    if (!w || (w.word !== "update" && w.word !== "wip")) return null;
    return w.word === "wip"
      ? t("wip", "Work in Progress", "Em Andamento",
          `"wip" ${w.n} times. Progress pending.`,
          `"wip" ${w.n} vezes. O progresso segue pendente.`)
      : t("update", "Update Enthusiast", "Rei do Update",
          `"update" ${w.n} times. Updated what? Nobody knows.`,
          `"update" ${w.n} vezes. Atualizou o quê? Ninguém sabe.`);
  },
  // One commit with 100k+ lines.
  (_d, s) => {
    const b = s?.biggest;
    if (!b || b.additions < 100_000) return null;
    return t("monolith", "The Monolith", "O Monólito",
      `+${n(b.additions, "en")} lines in one commit. Nobody reviewed that.`,
      `+${n(b.additions, "pt")} linhas num commit só. Ninguém revisou isso.`);
  },
  // At least double last year.
  (d, s) => {
    const last = s?.lastYearTotal ?? 0;
    if (last < 20 || d.contributions < last * 2) return null;
    return t("glowup", "The Glow Up", "A Virada",
      `${n(last, "en")} last year. ${n(d.contributions, "en")} this year. Who are you?`,
      `${n(last, "pt")} ano passado. ${n(d.contributions, "pt")} esse ano. Quem é você?`);
  },
  // 100+ days without a break.
  (d) => {
    if (d.longestStreak < 100) return null;
    return t("machine", "The Machine", "A Máquina",
      `${d.longestStreak} days in a row. Go touch grass.`,
      `${d.longestStreak} dias seguidos. Vai tocar na grama.`);
  },
  // 35%+ on weekends.
  (d) => {
    const all = sum(d.weekdays);
    const we = d.weekdays[0] + d.weekdays[6];
    if (all < 100 || we / all < 0.35) return null;
    return t("weekend", "Weekend Warrior", "Sem Fim de Semana",
      `${pct(we, all)}% of your code on weekends. Saturday is just Monday in disguise.`,
      `${pct(we, all)}% do código no fim de semana. Sábado é só uma segunda disfarçada.`);
  },
  // One repo took almost everything.
  (d) => {
    const all = sum(d.topRepos.map((r) => r.commits));
    const top = d.topRepos[0];
    if (!top || all < 100 || top.commits / all < 0.85) return null;
    return t("loyal", "Ride or Die", "Casado com o Repo",
      `${pct(top.commits, all)}% of your commits went to ${top.name}. That's a marriage.`,
      `${pct(top.commits, all)}% dos commits foram pro ${top.name}. Isso é casamento.`);
  },
  // Office hours: 70%+ between 9 and 18 on weekdays (hours from the sample, days from the calendar).
  (d, s) => {
    const h = s?.hours ?? [];
    const all = sum(h);
    const office = sum(h.slice(9, 18));
    const wk = sum(d.weekdays.slice(1, 6)) / Math.max(1, sum(d.weekdays));
    if (all < 20 || office / all < 0.7 || wk < 0.9) return null;
    return t("office", "Office Hours", "CLT Raiz",
      `${pct(office, all)}% of your commits between 9 and 6. HR is proud.`,
      `${pct(office, all)}% dos commits entre 9h e 18h. O RH te ama.`);
  },
  // Many languages, none on top.
  (d) => {
    if (d.languages.length < 5 || (d.languages[0]?.pct ?? 100) > 40) return null;
    return t("polyglot", "The Polyglot", "Poliglota",
      `${d.languages.length} languages and no favorite. Commitment issues.`,
      `${d.languages.length} linguagens e nenhuma favorita. Medo de compromisso.`);
  },
];

export function devTypeOf(d: WrappedData, s: WrappedStory | null, g: WrappedGame | null): DevType {
  for (const rule of RULES) {
    const hit = rule(d, s, g);
    if (hit) return hit;
  }
  return t("builder", "The Builder", "Pedreiro de Código",
    `${n(d.contributions, "en")} contributions, brick by brick.`,
    `${n(d.contributions, "pt")} contribuições, tijolo por tijolo.`);
}
