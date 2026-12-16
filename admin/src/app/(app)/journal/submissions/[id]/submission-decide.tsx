"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Alert, Button, Select, Textarea } from "@/components/ui";
import { api } from "@/lib/api";

const DECISIONS = ["InReview", "Accepted", "RevisionsRequested", "Rejected"];

// The editorial decision, with its note. Every change is appended to the submission's trail, and the writer sees the
// stage and the note behind their private link.
export function SubmissionDecide({ id, status }: { id: string; status: string }) {
  const t = useTranslations("journal.submission");
  const journal = useTranslations("journal");
  const common = useTranslations("common");
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    const result = await api.post(`magazine/submissions/${id}/decide`, {
      status: String(form.get("status") ?? ""),
      note: String(form.get("note") ?? "").trim() || null,
    });
    setBusy(false);
    if (!result.success) return setError(Object.values(result.errors ?? {}).flat()[0] ?? result.message ?? common("error"));
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Select name="status" label={t("decision")} defaultValue={status === "Received" ? "InReview" : "Accepted"}>
        {DECISIONS.map((s) => <option key={s} value={s}>{journal(`status.${s}`)}</option>)}
      </Select>
      <Textarea name="note" label={t("note")} hint={t("noteHint")} maxLength={2000} />
      {error ? <Alert>{error}</Alert> : null}
      <Button type="submit" disabled={busy}>{busy ? common("loading") : t("decide")}</Button>
    </form>
  );
}

// An accepted piece goes into an issue: the backend creates the article from it and links the two.
export function SubmissionSchedule({ id, issues }: { id: string; issues: { id: string; label: string }[] }) {
  const t = useTranslations("journal.submission");
  const common = useTranslations("common");
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    const result = await api.post(`magazine/submissions/${id}/schedule`, { issueId: String(form.get("issueId") ?? "") });
    setBusy(false);
    if (!result.success) return setError(Object.values(result.errors ?? {}).flat()[0] ?? result.message ?? common("error"));
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Select name="issueId" label={t("issue")} required defaultValue="">
        <option value="" disabled>{t("chooseIssue")}</option>
        {issues.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
      </Select>
      {error ? <Alert>{error}</Alert> : null}
      <Button type="submit" disabled={busy}>{busy ? common("loading") : t("schedule")}</Button>
    </form>
  );
}
