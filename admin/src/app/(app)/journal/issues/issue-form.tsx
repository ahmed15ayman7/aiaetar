"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

import { FormFooter, useForm, type Values } from "@/components/form";
import { Alert, Field, Select, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";

export type Issue = {
  id?: string;
  number?: number;
  year?: number;
  month?: number;
  title?: string;
  titleAr?: string | null;
  coverTopic?: string | null;
  coverTopicAr?: string | null;
  coverFileId?: string | null;
  pdfFileId?: string | null;
};

const months = Array.from({ length: 12 }, (_, i) => i + 1);

// An issue's identity: its printed number, its year and month (one issue per month and one per number), and the
// cover topic in both languages, and the cover image and the PDF (each uploaded to the magazine first, then linked by id).
export function IssueForm({ issue }: { issue?: Issue }) {
  const t = useTranslations("journal.issueForm");
  const common = useTranslations("common");
  const router = useRouter();
  const editing = Boolean(issue?.id);
  const now = new Date();

  // CreateMagazineIssueDtoValidator: the title is required and capped at 200, the cover topic at 300, the month is 1
  // to 12 and the year 2000 to 2100.
  function check(values: Values): Record<string, rules.RuleError> {
    return {
      title: rules.first(rules.required(values.title), rules.maxLength(values.title, 200)),
      titleAr: rules.maxLength(values.titleAr, 200),
      coverTopic: rules.maxLength(values.coverTopic, 300),
      coverTopicAr: rules.maxLength(values.coverTopicAr, 300),
      month: rules.range(values.month, 1, 12),
      year: rules.range(values.year, 2000, 2100),
    };
  }

  const form = useForm<Issue>({
    fields: ["title", "titleAr", "coverTopic", "coverTopicAr", "month", "year", "number", "cover", "pdf"],
    check,
    success: editing ? t("saved") : t("created"),
    autosave: editing,
  });

  return (
    <form
      className="flex flex-col gap-5"
      noValidate
      onSubmit={form.handle(async (values, data) => {
        const text = (name: string) => (values[name] ?? "").trim();
        const body: Record<string, unknown> = {
          title: text("title"),
          titleAr: text("titleAr") || null,
          coverTopic: text("coverTopic") || null,
          coverTopicAr: text("coverTopicAr") || null,
        };
        for (const [field, key] of [["cover", "coverFileId"], ["pdf", "pdfFileId"]]) {
          const file = data.get(field);
          if (!(file instanceof File) || file.size === 0) continue;
          const upload = new FormData();
          upload.append("file", file);
          const uploaded = await api.upload<{ id: string }>("magazine/files", upload);
          if (!uploaded.success) return uploaded;
          body[key] = uploaded.data?.id;
          // Uploaded once: an auto save that follows must not send the same file again.
          const input = document.getElementById(`f-${field}`);
          if (input instanceof HTMLInputElement) input.value = "";
        }
        if (!editing) {
          body.number = Number(text("number"));
          body.year = Number(text("year"));
          body.month = Number(text("month"));
        }
        return editing ? api.put<Issue>(`magazine/issues/${issue?.id}`, body) : api.post<Issue>("magazine/issues", body);
      }, (data) => router.push(`/journal/issues/${data?.id ?? issue?.id}`))}
    >
      {editing ? null : (
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label={t("number")} hint={t("numberHint")} type="number" min={1} required defaultValue={issue?.number} {...form.field("number")} />
          <Field label={t("year")} hint={t("yearHint")} type="number" min={2000} max={2100} required defaultValue={issue?.year ?? now.getFullYear()} {...form.field("year")} />
          <Select label={t("monthLabel")} hint={t("monthHint")} defaultValue={String(issue?.month ?? now.getMonth() + 1)} {...form.field("month")}>
            {months.map((m) => <option key={m} value={m}>{t(`month.${m}`)}</option>)}
          </Select>
        </div>
      )}
      <Field label={t("title")} hint={t("titleHint")} required maxLength={200} defaultValue={issue?.title} {...form.field("title")} />
      <Field label={t("titleAr")} hint={t("titleArHint")} dir="rtl" maxLength={200} defaultValue={issue?.titleAr ?? ""} {...form.field("titleAr")} />
      <Field label={t("coverTopic")} hint={t("coverTopicHint")} maxLength={300} defaultValue={issue?.coverTopic ?? ""} {...form.field("coverTopic")} />
      <Textarea label={t("coverTopicAr")} hint={t("coverTopicHint")} dir="rtl" maxLength={300} defaultValue={issue?.coverTopicAr ?? ""} {...form.field("coverTopicAr")} />
      <Field label={t("cover")} hint={issue?.coverFileId ? t("coverReplaceHint") : t("coverHint")} type="file" accept="image/jpeg,image/png" {...form.field("cover")} />
      <Field label={t("pdf")} hint={issue?.pdfFileId ? t("pdfReplaceHint") : t("pdfHint")} type="file" accept="application/pdf" {...form.field("pdf")} />
      <Alert tone="info">{t("filesNote")}</Alert>
      <FormFooter form={form} submit={editing ? t("save") : t("create")}
        cancel={{ label: common("cancel"), onClick: () => router.push(editing ? `/journal/issues/${issue?.id}` : "/journal") }}
        className="flex flex-wrap justify-end gap-3" />
    </form>
  );
}
