"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Alert, Button, Field, Textarea } from "@/components/ui";
import { api } from "@/lib/api";

export type Issue = {
  id?: string;
  number?: number;
  year?: number;
  month?: number;
  title?: string;
  titleAr?: string | null;
  coverTopic?: string | null;
  coverTopicAr?: string | null;
};

const months = Array.from({ length: 12 }, (_, i) => i + 1);

// An issue's identity: its printed number, its year and month (one issue per month and one per number), and the
// cover topic in both languages. The cover, the PDF and the page renditions are files, not text; see the note.
export function IssueForm({ issue }: { issue?: Issue }) {
  const t = useTranslations("journal.issueForm");
  const common = useTranslations("common");
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const editing = Boolean(issue?.id);
  const now = new Date();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const body: Record<string, unknown> = {
      title: text("title"),
      titleAr: text("titleAr") || null,
      coverTopic: text("coverTopic") || null,
      coverTopicAr: text("coverTopicAr") || null,
    };
    if (!editing) {
      body.number = Number(text("number"));
      body.year = Number(text("year"));
      body.month = Number(text("month"));
    }
    setBusy(true);
    setError(null);
    const result = editing ? await api.put<Issue>(`magazine/issues/${issue?.id}`, body) : await api.post<Issue>("magazine/issues", body);
    setBusy(false);
    if (!result.success) return setError(Object.values(result.errors ?? {}).flat()[0] ?? result.message ?? common("error"));
    router.push(`/journal/issues/${result.data?.id ?? issue?.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      {editing ? null : (
        <div className="grid gap-5 sm:grid-cols-3">
          <Field name="number" label={t("number")} type="number" min={1} required defaultValue={issue?.number} />
          <Field name="year" label={t("year")} type="number" min={2000} max={2100} required defaultValue={issue?.year ?? now.getFullYear()} />
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-ink">{t("monthLabel")}</span>
            <select name="month" defaultValue={String(issue?.month ?? now.getMonth() + 1)} className="h-11 rounded-md border border-line-strong bg-surface px-3 text-[15px] text-ink">
              {months.map((m) => <option key={m} value={m}>{t(`month.${m}`)}</option>)}
            </select>
          </label>
        </div>
      )}
      <Field name="title" label={t("title")} required maxLength={200} defaultValue={issue?.title} />
      <Field name="titleAr" label={t("titleAr")} dir="rtl" maxLength={200} defaultValue={issue?.titleAr ?? ""} />
      <Field name="coverTopic" label={t("coverTopic")} maxLength={300} defaultValue={issue?.coverTopic ?? ""} />
      <Textarea name="coverTopicAr" label={t("coverTopicAr")} dir="rtl" maxLength={300} defaultValue={issue?.coverTopicAr ?? ""} />
      <p className="rounded-lg bg-surface-sunken px-4 py-3 text-sm text-ink-muted">{t("filesNote")}</p>
      {error ? <Alert>{error}</Alert> : null}
      <div className="flex flex-wrap justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.push(editing ? `/journal/issues/${issue?.id}` : "/journal")}>{common("cancel")}</Button>
        <Button type="submit" disabled={busy}>{busy ? common("loading") : editing ? t("save") : t("create")}</Button>
      </div>
    </form>
  );
}
