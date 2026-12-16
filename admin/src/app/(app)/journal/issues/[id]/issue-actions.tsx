"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Alert, Button, Field } from "@/components/ui";
import { api } from "@/lib/api";

// Scheduling takes a Cairo wall-clock time and stores it in UTC; publishing is immediate. Both need the issue PDF,
// which the backend refuses without (Magazine.IssuePdfRequired).
export function IssueActions({ id, status, hasPdf }: { id: string; status: string; hasPdf: boolean }) {
  const t = useTranslations("journal.issueAction");
  const common = useTranslations("common");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(path: string, body?: unknown) {
    setBusy(true);
    setError(null);
    const result = await api.post(`magazine/issues/${id}/${path}`, body);
    setBusy(false);
    if (!result.success) return setError(Object.values(result.errors ?? {}).flat()[0] ?? result.message ?? common("error"));
    setOpen(false);
    router.refresh();
  }

  function schedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("scheduledAt") ?? "");
    void send("schedule", { scheduledAt: value });
  }

  if (status === "Published") return null;

  return (
    <div className="flex w-full flex-col items-end gap-3 sm:w-auto">
      <div className="flex flex-wrap justify-end gap-3">
        <Button variant="outline" disabled={busy || !hasPdf} title={hasPdf ? undefined : t("needPdf")} aria-expanded={open} onClick={() => { setOpen(!open); setError(null); }}>
          {t("schedule")}
        </Button>
        <Button disabled={busy || !hasPdf} title={hasPdf ? undefined : t("needPdf")} onClick={() => void send("publish")}>{t("publish")}</Button>
      </div>
      {!hasPdf ? <p className="text-[13px] text-suspended">{t("needPdf")}</p> : null}
      {error && !open ? <Alert>{error}</Alert> : null}
      {open ? (
        <form onSubmit={schedule} className="flex w-full max-w-md flex-col gap-4 rounded-lg border border-line bg-surface p-5 shadow-card">
          <h2 className="text-lg font-bold text-heading">{t("schedule")}</h2>
          <p className="text-sm text-ink-muted">{t("scheduleHint")}</p>
          <Field name="scheduledAt" label={t("scheduledAt")} type="datetime-local" required />
          {error ? <Alert>{error}</Alert> : null}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>{common("cancel")}</Button>
            <Button type="submit" disabled={busy}>{busy ? common("loading") : t("schedule")}</Button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
