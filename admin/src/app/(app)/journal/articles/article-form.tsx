"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

import { FormFooter, useForm, type Values } from "@/components/form";
import { Field, Select, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";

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
  const editing = Boolean(article?.id);

  // MagazineValidators, field by field. The slug cap is the server's 160, not the 200 the input used to allow: the
  // column holds 160, so a longer slug was accepted by the form and refused by the API.
  function check(values: Values): Record<string, rules.RuleError> {
    return {
      title: rules.first(rules.required(values.title), rules.maxLength(values.title, 300)),
      titleAr: rules.maxLength(values.titleAr, 300),
      author: rules.first(rules.required(values.author), rules.maxLength(values.author, 200)),
      summary: rules.maxLength(values.summary, 1000),
      summaryAr: rules.maxLength(values.summaryAr, 1000),
      slug: rules.maxLength(values.slug, 160),
    };
  }

  const form = useForm<Article>({
    fields: ["title", "titleAr", "author", "summary", "summaryAr", "slug", "bodyHtml", "bodyHtmlAr", "pageNumber", "issueId", "categoryId"],
    check,
    success: editing ? t("saved") : t("created"),
  });

  return (
    <form
      className="flex flex-col gap-5"
      noValidate
      onSubmit={form.handle(async (values) => {
        const text = (name: string) => (values[name] ?? "").trim();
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
        const result = editing ? await api.put<Article>(`magazine/articles/${article?.id}`, body) : await api.post<Article>("magazine/articles", body);
        if (result.success) router.push(`/journal/articles/${result.data?.id ?? article?.id}`);
        return result;
      })}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Select name="issueId" label={t("issue")} defaultValue={article?.issueId ?? ""} hint={t("issueHint")}>
          <option value="">{t("noIssue")}</option>
          {issues.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
        </Select>
        <Select name="categoryId" label={t("category")} defaultValue={article?.categoryId ?? ""} hint={t("categoryHint")}>
          <option value="">{t("noCategory")}</option>
          {categories.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
        </Select>
      </div>
      {editing ? null : <Field label={t("slug")} hint={t("slugHint")} maxLength={160} dir="ltr" {...form.field("slug")} />}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t("title")} hint={t("titleHint")} required maxLength={300} defaultValue={article?.title} {...form.field("title")} />
        <Field label={t("titleAr")} hint={t("titleArHint")} dir="rtl" maxLength={300} defaultValue={article?.titleAr ?? ""} {...form.field("titleAr")} />
        <Field label={t("author")} hint={t("authorHint")} required maxLength={200} defaultValue={article?.author} {...form.field("author")} />
        <Field label={t("pageNumber")} hint={t("pageNumberHint")} type="number" min={1} defaultValue={article?.pageNumber ?? ""} {...form.field("pageNumber")} />
      </div>
      <Textarea label={t("summary")} hint={t("summaryHint")} maxLength={1000} defaultValue={article?.summary ?? ""} {...form.field("summary")} />
      <Textarea label={t("summaryAr")} hint={t("summaryHint")} dir="rtl" maxLength={1000} defaultValue={article?.summaryAr ?? ""} {...form.field("summaryAr")} />
      <Textarea label={t("bodyHtml")} hint={t("bodyHint")} defaultValue={article?.bodyHtml ?? ""} className="min-h-40" {...form.field("bodyHtml")} />
      <Textarea label={t("bodyHtmlAr")} hint={t("bodyHint")} dir="rtl" defaultValue={article?.bodyHtmlAr ?? ""} className="min-h-40" {...form.field("bodyHtmlAr")} />
      <FormFooter form={form} submit={editing ? t("save") : t("create")}
        cancel={{ label: common("cancel"), onClick: () => router.push(editing ? `/journal/articles/${article?.id}` : "/journal/articles") }}
        className="flex flex-wrap justify-end gap-3" />
    </form>
  );
}
