// The public programs, read from the system's own endpoint rather than a list kept in the site. Published programs
// and open cohorts only, as the API serves them. The API answers in one culture per request, so the page asks twice
// and both languages travel with the program - the site's language switch is client-side and must not refetch.
import { backend } from "./backend";

export type SiteProgramCategory = "diploma" | "short" | "elearning" | "workshop";

type PublicProgram = {
  code: string;
  title: string;
  description?: string | null;
  category: string;
  hours: number;
  validityMonths?: number | null;
  fee: number;
  openCohorts?: { code?: string }[] | null;
};

export type SiteProgram = {
  code: string;
  category: SiteProgramCategory;
  mode: "onsite" | "online";
  hours: number;
  openCohorts: number;
  en: { title: string; description: string };
  ar: { title: string; description: string };
};

// The system's ProgramCategory (Diploma, Course, Online, Workshop) onto the site's filter buckets.
const categoryOf = (category: string): SiteProgramCategory =>
  category === "Diploma" ? "diploma" : category === "Online" ? "elearning" : category === "Workshop" ? "workshop" : "short";

export async function getPublishedPrograms(): Promise<{ ok: boolean; items: SiteProgram[] }> {
  const [en, ar] = await Promise.all([
    backend.get<PublicProgram[]>("/api/v1/public/programs", { "Accept-Language": "en" }),
    backend.get<PublicProgram[]>("/api/v1/public/programs", { "Accept-Language": "ar" }),
  ]);
  if (!en.ok || !ar.ok) return { ok: false, items: [] };

  const arabic = new Map((ar.data ?? []).map((p) => [p.code, p]));
  const items = (en.data ?? []).map((p) => {
    const a = arabic.get(p.code) ?? p;
    return {
      code: p.code,
      category: categoryOf(p.category),
      mode: p.category === "Online" ? "online" : "onsite",
      hours: p.hours,
      openCohorts: p.openCohorts?.length ?? 0,
      en: { title: p.title, description: p.description ?? "" },
      ar: { title: a.title, description: a.description ?? "" },
    } satisfies SiteProgram;
  });
  return { ok: true, items };
}
