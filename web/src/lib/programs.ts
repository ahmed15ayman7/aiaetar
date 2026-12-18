// The public catalogue, as the system's API answers it and as the site draws it. The site keeps no copy of the
// programs: an import, a price or a new program shows up here the moment the API answers with it.
//
// The catalogue is honest about what it does not know. Hours are recorded for some programs and not for others, and
// a program without hours gets a card without a duration - never a zero, never a dash pretending to be a figure, and
// never a fallback to the weeks the old hardcoded list carried. The fee stays in the API's payload for later, and is
// dropped here: the site renders no price, so no card shape below can carry one.

export type ApiProgram = {
  code: string;
  title: string;
  description: string | null;
  category: string;
  hours: number | null;
  validityMonths: number | null;
  fee: number;
  siteCategory: string;
  delivery: string;
  level: string | null;
  imagePath: string | null;
  modules: unknown[];
  openCohorts: unknown[];
};

export type SiteCategory = "diploma" | "short" | "elearning" | "leadership" | "engineering";
export type Delivery = "onsite" | "online" | "blended";
export type Level = "basic" | "intermediate" | "advanced";

export type ProgramCard = {
  code: string;
  title: string;
  description: string | null;
  category: SiteCategory;
  delivery: Delivery;
  level: Level | null;
  hours: number | null;
  image: string | null;
};

// The five buckets the page filters by, in the order the page shows them.
export const siteCategories: SiteCategory[] = ["diploma", "short", "elearning", "leadership", "engineering"];

const categoryByApi: Record<string, SiteCategory> = {
  Diploma: "diploma",
  Short: "short",
  Elearning: "elearning",
  Leadership: "leadership",
  Engineering: "engineering",
};

const deliveryByApi: Record<string, Delivery> = { Onsite: "onsite", Online: "online", Blended: "blended" };

const levelByApi: Record<string, Level> = { Basic: "basic", Intermediate: "intermediate", Advanced: "advanced" };

// The catalogue is one list per language, because the page switches language without a request. Every card carries
// what both languages agree on (hours, bucket, delivery, image) and the words of its own language.
export type Catalogue = { en: ProgramCard[]; ar: ProgramCard[] };

function cardFrom(program: ApiProgram, title: string, description: string | null): ProgramCard {
  return {
    code: program.code,
    title,
    description,
    category: categoryByApi[program.siteCategory] ?? "short",
    delivery: deliveryByApi[program.delivery] ?? "onsite",
    level: program.level ? (levelByApi[program.level] ?? null) : null,
    hours: program.hours,
    image: program.imagePath,
  };
}

export function buildCatalogue(english: ApiProgram[], arabic: ApiProgram[]): Catalogue {
  const arabicByCode = new Map(arabic.map((program) => [program.code, program]));

  const en: ProgramCard[] = [];
  const ar: ProgramCard[] = [];
  for (const program of english) {
    const other = arabicByCode.get(program.code);
    en.push(cardFrom(program, program.title, program.description));
    ar.push(
      other
        ? cardFrom(program, other.title || program.title, other.description ?? program.description)
        : cardFrom(program, program.title, program.description)
    );
  }

  // The old page grouped its cards by bucket; keep that, and let the code break ties inside a bucket.
  const order = (card: ProgramCard) => siteCategories.indexOf(card.category);
  const byBucketThenCode = (a: ProgramCard, b: ProgramCard) => order(a) - order(b) || a.code.localeCompare(b.code);

  return { en: en.sort(byBucketThenCode), ar: ar.sort(byBucketThenCode) };
}

// What the page shows: every card in the chosen language, narrowed to one bucket only when a filter is on. The "all"
// case is the catalogue itself - the page must never show fewer programs than the list it replaced.
export function cardsFor(catalogue: Catalogue, locale: "en" | "ar", bucket: SiteCategory | "all"): ProgramCard[] {
  const cards = catalogue[locale];
  return bucket === "all" ? cards : cards.filter((card) => card.category === bucket);
}

// The home page's four: the head of the same list the programs page draws, so the two pages cannot disagree about a
// program's duration, its photograph or its bucket.
export function featuredCards(catalogue: Catalogue, locale: "en" | "ar", count = 4): ProgramCard[] {
  return cardsFor(catalogue, locale, "all").slice(0, count);
}

// next/image only optimises the hosts listed in next.config.ts; it throws on any other. A programme picture uploaded
// in the dashboard comes from the API (and a pasted link may come from anywhere), so those are shown as they are.
const OPTIMISED_HOSTS = /^https:\/\/(images\.unsplash\.com|picsum\.photos|fastly\.picsum\.photos|res\.cloudinary\.com)\//;
export const unoptimisedImage = (src: string) => !src.startsWith("/") && !OPTIMISED_HOSTS.test(src);
