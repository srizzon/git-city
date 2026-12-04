import type { WrappedCity, WrappedData } from "@/lib/wrapped-shared";

// The landing's famous devs (safe for the client): who they are and their groups.

export type Group = "tools" | "web" | "ai" | "creators";
export const GROUPS: { id: Group; en: string; pt: string }[] = [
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
  /** The card that shows on their tile: the first of these they have. */
  cards: string[];
}

export const FAMOUS: Famous[] = [
  { login: "dhh", group: "tools", name: "DHH", bio: { en: "Created Ruby on Rails", pt: "Criou o Ruby on Rails" }, cards: ["tiles"] },
  { login: "matz", group: "tools", name: "Matz", bio: { en: "Created Ruby", pt: "Criou o Ruby" }, cards: ["calendar"] },
  { login: "shadcn", group: "web", name: "shadcn", bio: { en: "Made shadcn/ui", pt: "Criou o shadcn/ui" }, cards: ["duel", "tiles"] },
  { login: "taylorotwell", group: "tools", name: "Taylor Otwell", bio: { en: "Created Laravel", pt: "Criou o Laravel" }, cards: ["receipt"] },
  { login: "antfu", group: "web", name: "Anthony Fu", bio: { en: "Vue, Vite and Nuxt core team; made Vitest", pt: "Time do Vue, Vite e Nuxt; criou o Vitest" }, cards: ["tiles"] },
  { login: "mitchellh", group: "tools", name: "Mitchell Hashimoto", bio: { en: "Co-founded HashiCorp, now makes Ghostty", pt: "Cofundou a HashiCorp, hoje faz o Ghostty" }, cards: ["duel", "summary"] },
  { login: "ThePrimeagen", group: "creators", name: "ThePrimeagen", bio: { en: "Streamer, ex-Netflix engineer", pt: "Streamer, ex-engenheiro da Netflix" }, cards: ["duel", "summary"] },
  { login: "simonw", group: "ai", name: "Simon Willison", bio: { en: "Co-created Django, makes Datasette", pt: "Cocriou o Django, faz o Datasette" }, cards: ["receipt"] },
  { login: "kentcdodds", group: "creators", name: "Kent C. Dodds", bio: { en: "Made Testing Library, teaches Epic React", pt: "Criou o Testing Library, ensina Epic React" }, cards: ["summary"] },
  { login: "t3dotgg", group: "creators", name: "Theo", bio: { en: "YouTuber, makes T3 Chat", pt: "YouTuber, faz o T3 Chat" }, cards: ["tiles"] },
  { login: "Jarred-Sumner", group: "tools", name: "Jarred Sumner", bio: { en: "Created Bun", pt: "Criou o Bun" }, cards: ["calendar"] },
  { login: "ggerganov", group: "ai", name: "Georgi Gerganov", bio: { en: "Made llama.cpp: LLMs on your laptop", pt: "Criou o llama.cpp: LLMs no seu notebook" }, cards: ["duel", "receipt"] },
  { login: "tannerlinsley", group: "web", name: "Tanner Linsley", bio: { en: "Made TanStack", pt: "Criou o TanStack" }, cards: ["summary"] },
  { login: "Rich-Harris", group: "web", name: "Rich Harris", bio: { en: "Created Svelte", pt: "Criou o Svelte" }, cards: ["tiles"] },
  { login: "geohot", group: "ai", name: "George Hotz", bio: { en: "First iPhone jailbreak, now tinygrad", pt: "Primeiro jailbreak do iPhone, hoje tinygrad" }, cards: ["tiles"] },
  { login: "mrdoob", group: "web", name: "Mr.doob", bio: { en: "Created three.js", pt: "Criou o three.js" }, cards: ["calendar"] },
  { login: "wesbos", group: "creators", name: "Wes Bos", bio: { en: "Teaches JavaScript, co-hosts Syntax", pt: "Ensina JavaScript, apresenta o Syntax" }, cards: ["duel", "tiles"] },
  { login: "antirez", group: "tools", name: "antirez", bio: { en: "Created Redis", pt: "Criou o Redis" }, cards: ["summary"] },
  { login: "karpathy", group: "ai", name: "Andrej Karpathy", bio: { en: "Co-founded OpenAI, led AI at Tesla", pt: "Cofundou a OpenAI, liderou a IA da Tesla" }, cards: ["summary"] },
  { login: "bcherny", group: "ai", name: "Boris Cherny", bio: { en: "Created Claude Code", pt: "Criou o Claude Code" }, cards: ["calendar"] },
];

export interface FamousEntry {
  famous: Famous;
  data: WrappedData;
  city: WrappedCity;
}


/** The landing hero's board in Portuguese: Brazilian devs Brazilian readers know. Bios are pt only. */
export const HERO_BR: { login: string; name: string; bio: string }[] = [
  { login: "josevalim", name: "José Valim", bio: "Criou o Elixir. Você, um to-do list" },
  { login: "zenorocha", name: "Zeno Rocha", bio: "Deixou seu editor roxo com o Dracula" },
  { login: "filipedeschamps", name: "Filipe Deschamps", bio: "O Michel Teló da bolha dev" },
  { login: "akitaonrails", name: "Fabio Akita", bio: "Vídeo de 2h e você assiste inteiro" },
  { login: "diego3g", name: "Diego Fernandes", bio: "Te fez virar a noite numa NLW" },
  { login: "gustavoguanabara", name: "Gustavo Guanabara", bio: "Ainda te chama de gafanhoto" },
  { login: "loiane", name: "Loiane Groner", bio: "Cursos grátis no Loiane Training" },
  { login: "rafaballerini", name: "Rafaella Ballerini", bio: "Cria conteúdo de programação" },
  { login: "maykbrito", name: "Mayk Brito", bio: "Ensina JavaScript e React" },
  { login: "ErickWendel", name: "Erick Wendel", bio: "Recriou o Node.js do zero, por diversão" },
  { login: "lucasmontano", name: "Lucas Montano", bio: "do canal Lucas Montano" },
  { login: "omariosouto", name: "Mario Souto", bio: "Canal DevSoutinho" },
  { login: "felipefialho", name: "Felipe Fialho", bio: "Fundou a comunidade Front-End BR" },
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
