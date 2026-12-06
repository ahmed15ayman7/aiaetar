import { backend } from "./backend";

// The magazine's public shapes, exactly as the API returns them. Only published issues and published articles are
// reachable through these endpoints; drafts and scheduled ones never appear here.
export type IssueSummary = {
  id: string;
  number: number;
  year: number;
  month: number;
  title: string;
  titleAr?: string | null;
  coverTopic?: string | null;
  coverTopicAr?: string | null;
  coverUrl?: string | null;
  pdfUrl?: string | null;
  publishedAt?: string | null;
  readUrl: string;
  pages: { pageNumber: number; imageUrl?: string | null; largeImageUrl?: string | null; text?: string | null }[];
  articles: ArticleSummary[];
};

export type ArticleSummary = {
  id: string;
  slug: string;
  title: string;
  titleAr?: string | null;
  author: string;
  categoryName?: string | null;
  issueRef?: string | null;
  pageNumber?: number | null;
  publishedAt?: string | null;
};

export type Article = ArticleSummary & {
  summary?: string | null;
  summaryAr?: string | null;
  bodyHtml?: string | null;
  bodyHtmlAr?: string | null;
  imageUrl?: string | null;
  categoryNameAr?: string | null;
  issue?: { number: number; year: number; month: number; title: string; readUrl: string } | null;
};

export type Category = { id: string; slug: string; name: string; nameAr?: string | null };

export type MagazineHome = {
  latestIssue: IssueSummary | null;
  latestArticles: ArticleSummary[];
  categories: Category[];
  recentIssues: IssueSummary[];
};

type Page<T> = { items: T[]; pageIndex: number; pageSize: number; totalItems: number; totalPages: number };

// The magazine changes when someone publishes, so a short window is enough and keeps the site fast.
export const magazineHome = () => backend.get<MagazineHome>("/api/v1/public/magazine");
export const magazineIssues = (year?: number) =>
  backend.get<Page<IssueSummary>>(`/api/v1/public/magazine/issues?pageSize=48${year ? `&year=${year}` : ""}`);
export const magazineIssue = (period: string) =>
  backend.get<IssueSummary>(`/api/v1/public/magazine/issues/${period}`);
export const magazineArticle = (slug: string) =>
  backend.get<Article>(`/api/v1/public/magazine/articles/${encodeURIComponent(slug)}`);

export const periodOf = (issue: { year: number; month: number }) => `${issue.year}-${String(issue.month).padStart(2, "0")}`;
