"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Alert, Button, Field, Select, Textarea } from "@/components/ui";
import { api } from "@/lib/api";

type Option = { id: string; label: string };
export type Article = {
  id?: string;
  issueId?: string | null;
  categoryId?: string | null;
  slug?: string;
  title?: string;
  titleAr?: string | null;
  author?: string;
  summary?: string | null;
  summaryAr?: string | null;
  bodyHtml?: string | null;
  bodyHtmlAr?: string | null;
  pageNumber?: number | null;
};

// An article: the issue it opens in, its category, its slug (the public URL), both languages, and the page number
// that the reader jumps to. Publishing it needs the publish permission; the backend refuses a second slug.
export function ArticleForm({ article, issues, categories }: { article?: Article; issues: Option[]; categories: Option[] }) {
  const t = useTranslations("journal.articleForm");
  const common = useTranslations("common");
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const editing = Boolean(article?.id);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const body: Record<string, unknown> = {
      issueId: text("issueId") || null,
      categoryId: text("categoryId") || null,
      title: text("title"),
      titleAr: text("titleAr") || null,
      author: text("author"),
      summary: text("summary") || null,
      summaryAr: text("summaryAr") || null,
      bodyHtml: text("bodyHtml") || null,
      bodyHtmlAr: text("bodyHtmlAr") || null,
      pageNumber: text("pageNumber") ? Number(text("pageNumber")) : null,
    };
    if (!editing) body.slug = text("slug") || null;
    setBusy(true);
    setError(null);
    const result = editing ? await api.put<Article>(`magazine/articles/${article?.id}`, body) : await api.post<Article>("magazine/articles", body);
    setBusy(false);
    if (!result.success) return setError(Object.values(result.errors ?? {}).flat()[0] ?? result.message ?? common("error"));
    router.push(`/journal/articles/${result.data?.id ?? article?.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Select name="issueId" label={t("issue")} defaultValue={article?.issueId ?? ""} hint={t("issueHint")}>
          <option value="">{t("noIssue")}</option>
          {issues.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
        </Select>
        <Select name="categoryId" label={t("category")} defaultValue={article?.categoryId ?? ""}>
          <option value="">{t("noCategory")}</option>
          {categories.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
        </Select>
      </div>
      {editing ? null : <Field name="slug" label={t("slug")} hint={t("slugHint")} maxLength={200} dir="ltr" />}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="title" label={t("title")} required maxLength={300} defaultValue={article?.title} />
        <Field name="titleAr" label={t("titleAr")} dir="rtl" maxLength={300} defaultValue={article?.titleAr ?? ""} />
        <Field name="author" label={t("author")} required maxLength={200} defaultValue={article?.author} />
        <Field name="pageNumber" label={t("pageNumber")} type="number" min={1} defaultValue={article?.pageNumber ?? ""} />
      </div>
      <Textarea name="summary" label={t("summary")} maxLength={1000} defaultValue={article?.summary ?? ""} />
      <Textarea name="summaryAr" label={t("summaryAr")} dir="rtl" maxLength={1000} defaultValue={article?.summaryAr ?? ""} />
      <Textarea name="bodyHtml" label={t("bodyHtml")} hint={t("bodyHint")} defaultValue={article?.bodyHtml ?? ""} className="min-h-40" />
      <Textarea name="bodyHtmlAr" label={t("bodyHtmlAr")} hint={t("bodyHint")} dir="rtl" defaultValue={article?.bodyHtmlAr ?? ""} className="min-h-40" />
      {error ? <Alert>{error}</Alert> : null}
      <div className="flex flex-wrap justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.push(editing ? `/journal/articles/${article?.id}` : "/journal/articles")}>{common("cancel")}</Button>
        <Button type="submit" disabled={busy}>{busy ? common("loading") : editing ? t("save") : t("create")}</Button>
      </div>
    </form>
  );
}
