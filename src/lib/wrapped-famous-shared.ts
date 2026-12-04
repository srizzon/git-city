import type { WrappedCity, WrappedData, WrappedGame, WrappedStory } from "@/lib/wrapped-shared";

// The landing's famous devs (safe for the client): who they are and their groups.

/** "br": Brazilian devs, shown only to Portuguese readers. */
export type Group = "br" | "tools" | "web" | "ai" | "creators";
/** The carousel's tabs: everyone first, then each group. */
export type Tab = "all" | Group;
export const GROUPS: { id: Tab; en: string; pt: string }[] = [
  { id: "all", en: "All", pt: "Todos" },
  { id: "br", en: "Brazil", pt: "Brasil" },
  { id: "tools", en: "Languages & tools", pt: "Linguagens e ferramentas" },
  { id: "web", en: "Web", pt: "Web" },
  { id: "ai", en: "AI", pt: "IA" },
  { id: "creators", en: "Creators", pt: "Criadores de conteúdo" },
];

export interface Famous {
  login: string;
  group: Group;
  name: string;
  bio: { en: string; pt: string };
  /** The story whose share card shows on their tile: the first of these they have. */
  cards: string[];
}

export const FAMOUS: Famous[] = [
  { login: "dhh", group: "tools", name: "DHH", bio: { en: "Created Ruby on Rails", pt: "Criou o Ruby on Rails" }, cards: ["total"] },
  { login: "matz", group: "tools", name: "Matz", bio: { en: "Created Ruby", pt: "Criou o Ruby" }, cards: ["dev-card", "streak", "total"] },
  { login: "shadcn", group: "web", name: "shadcn", bio: { en: "Made shadcn/ui", pt: "Criou o shadcn/ui" }, cards: ["hit", "total"] },
  { login: "taylorotwell", group: "tools", name: "Taylor Otwell", bio: { en: "Created Laravel", pt: "Criou o Laravel" }, cards: ["language", "total"] },
  { login: "antfu", group: "web", name: "Anthony Fu", bio: { en: "Vue, Vite and Nuxt core team; made Vitest", pt: "Time do Vue, Vite e Nuxt; criou o Vitest" }, cards: ["place", "total"] },
  { login: "mitchellh", group: "tools", name: "Mitchell Hashimoto", bio: { en: "Co-founded HashiCorp, now makes Ghostty", pt: "Cofundou a HashiCorp, hoje faz o Ghostty" }, cards: ["vibe", "total"] },
  { login: "ThePrimeagen", group: "creators", name: "ThePrimeagen", bio: { en: "Streamer, ex-Netflix engineer", pt: "Streamer, ex-engenheiro da Netflix" }, cards: ["streak", "total"] },
  { login: "simonw", group: "ai", name: "Simon Willison", bio: { en: "Co-created Django, makes Datasette", pt: "Cocriou o Django, faz o Datasette" }, cards: ["total"] },
  { login: "kentcdodds", group: "creators", name: "Kent C. Dodds", bio: { en: "Made Testing Library, teaches Epic React", pt: "Criou o Testing Library, ensina Epic React" }, cards: ["language", "total"] },
  { login: "t3dotgg", group: "creators", name: "Theo", bio: { en: "YouTuber, makes T3 Chat", pt: "YouTuber, faz o T3 Chat" }, cards: ["vibe", "total"] },
  { login: "Jarred-Sumner", group: "tools", name: "Jarred Sumner", bio: { en: "Created Bun", pt: "Criou o Bun" }, cards: ["place", "total"] },
  { login: "ggerganov", group: "ai", name: "Georgi Gerganov", bio: { en: "Made llama.cpp: LLMs on your laptop", pt: "Criou o llama.cpp: LLMs no seu notebook" }, cards: ["hit", "total"] },
  { login: "tannerlinsley", group: "web", name: "Tanner Linsley", bio: { en: "Made TanStack", pt: "Criou o TanStack" }, cards: ["growth", "total"] },
  { login: "Rich-Harris", group: "web", name: "Rich Harris", bio: { en: "Created Svelte", pt: "Criou o Svelte" }, cards: ["streak", "language", "total"] },
  { login: "geohot", group: "ai", name: "George Hotz", bio: { en: "First iPhone jailbreak, now tinygrad", pt: "Primeiro jailbreak do iPhone, hoje tinygrad" }, cards: ["language", "total"] },
  { login: "mrdoob", group: "web", name: "Mr.doob", bio: { en: "Created three.js", pt: "Criou o three.js" }, cards: ["streak", "total"] },
  { login: "wesbos", group: "creators", name: "Wes Bos", bio: { en: "Teaches JavaScript, co-hosts Syntax", pt: "Ensina JavaScript, apresenta o Syntax" }, cards: ["total"] },
  { login: "antirez", group: "tools", name: "antirez", bio: { en: "Created Redis", pt: "Criou o Redis" }, cards: ["place", "total"] },
  { login: "karpathy", group: "ai", name: "Andrej Karpathy", bio: { en: "Co-founded OpenAI, led AI at Tesla", pt: "Cofundou a OpenAI, liderou a IA da Tesla" }, cards: ["hit", "total"] },
  { login: "bcherny", group: "ai", name: "Boris Cherny", bio: { en: "Created Claude Code", pt: "Criou o Claude Code" }, cards: ["vibe", "total"] },
  { login: "akitaonrails", group: "br", name: "Fabio Akita", bio: { en: "Makes the Akitando channel", pt: "Faz o canal Akitando" }, cards: ["vibe", "total"] },
  { login: "filipedeschamps", group: "br", name: "Filipe Deschamps", bio: { en: "YouTuber, made TabNews", pt: "YouTuber, criou o TabNews" }, cards: ["dev-card", "total"] },
  { login: "rafaballerini", group: "br", name: "Rafaella Ballerini", bio: { en: "Makes coding content", pt: "Cria conteúdo de programação" }, cards: ["streak", "total"] },
  { login: "diego3g", group: "br", name: "Diego Fernandes", bio: { en: "Co-founded Rocketseat", pt: "Cofundou a Rocketseat" }, cards: ["streak", "total"] },
  { login: "josevalim", group: "br", name: "José Valim", bio: { en: "Created Elixir", pt: "Criou o Elixir" }, cards: ["hit", "total"] },
  { login: "maykbrito", group: "br", name: "Mayk Brito", bio: { en: "Teaches at Rocketseat", pt: "Ensina na Rocketseat" }, cards: ["language", "total"] },
  { login: "lucasmontano", group: "br", name: "Lucas Montano", bio: { en: "Makes the Lucas Montano channel", pt: "Faz o canal Lucas Montano" }, cards: ["vibe", "total"] },
  { login: "omariosouto", group: "br", name: "Mario Souto", bio: { en: "Makes the DevSoutinho channel", pt: "Faz o canal DevSoutinho" }, cards: ["place", "total"] },
  { login: "loiane", group: "br", name: "Loiane Groner", bio: { en: "Free coding courses and articles", pt: "Cursos e artigos gratuitos de programação" }, cards: ["language", "total"] },
  { login: "felipefialho", group: "br", name: "Felipe Fialho", bio: { en: "Founded Frontend Brasil", pt: "Fundou o Frontend Brasil" }, cards: ["place", "total"] },
];

/** The "All" tab's order: the best-known devs with the best-looking cards first; the rest follow in list order. */
/** Portuguese readers' "Todos": Brazilian devs first, mixed with the best-known ones. */
export const FEATURED_PT = ["akitaonrails", "ThePrimeagen", "filipedeschamps", "t3dotgg", "rafaballerini", "dhh", "diego3g", "matz", "josevalim", "taylorotwell", "lucasmontano", "antfu", "maykbrito", "karpathy", "omariosouto", "geohot", "loiane", "kentcdodds", "felipefialho"];
export const FEATURED = ["ThePrimeagen", "t3dotgg", "dhh", "matz", "taylorotwell", "antfu", "karpathy", "geohot", "kentcdodds", "shadcn", "mitchellh", "simonw", "Rich-Harris", "ggerganov"];

export interface FamousEntry {
  famous: Famous;
  data: WrappedData;
  city: WrappedCity;
  /** The story extras their share cards draw (null when GitHub or the city had nothing). */
  story: WrappedStory | null;
  game: WrappedGame | null;
}


/** The landing hero's board: a fixed cast per language, ranked live by their 2026. English readers
 * get devs the whole world knows, Portuguese readers Brazilian devs. Bios are the jokes devs make about them. */
type HeroDev = { login: string; name: string; bio: string };
export const HERO_EN: HeroDev[] = [
  { login: "t3dotgg", name: "Theo", bio: "Already has a video on it" },
  { login: "dhh", name: "DHH", bio: "Races Le Mans on the side" },
  { login: "matz", name: "Matz", bio: "Matz is nice, so we are nice" },
  { login: "taylorotwell", name: "Taylor Otwell", bio: "Made PHP cool again" },
  { login: "kentcdodds", name: "Kent C. Dodds", bio: "Write tests. Not too many." },
  { login: "simonw", name: "Simon Willison", bio: "Rates every LLM by pelicans" },
  { login: "mitchellh", name: "Mitchell Hashimoto", bio: "Quit HashiCorp for a terminal" },
];
export const HERO_BR: HeroDev[] = [
  { login: "akitaonrails", name: "Fabio Akita", bio: "Vídeo de 2h e você assiste inteiro" },
  { login: "diego3g", name: "Diego Fernandes", bio: "Te fez virar a noite numa NLW" },
  { login: "filipedeschamps", name: "Filipe Deschamps", bio: "O Michel Teló da bolha dev" },
  { login: "maykbrito", name: "Mayk Brito", bio: "Ensina JavaScript e React" },
  { login: "josevalim", name: "José Valim", bio: "Criou o Elixir. Você, um to-do list" },
  { login: "omariosouto", name: "Mario Souto", bio: "Canal DevSoutinho" },
  { login: "lucasmontano", name: "Lucas Montano", bio: "do canal Lucas Montano" },
];

/** Who the hero's headline asks about, per language. */
export const HERO_RIVAL = { en: "t3dotgg", pt: "filipedeschamps" };

/** One row of the hero board. */
export interface HeroRow {
  login: string;
  name: string;
  bio: string;
  avatar: string;
  n: number;
}
