"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { FormFooter, useAction, useForm, type Values } from "@/components/form";
import { Alert, Button, Field } from "@/components/ui";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";

// Scheduling takes a Cairo wall-clock time and stores it in UTC; publishing is immediate. Both need the issue PDF,
// which the backend refuses without (Magazine.IssuePdfRequired).
export function IssueActions({ id, status, hasPdf }: { id: string; status: string; hasPdf: boolean }) {
  const t = useTranslations("journal.issueAction");
  const common = useTranslations("common");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const publishing = useAction();

  // MagazineValidators only says the time has to be there; the past is refused further in, which is why the hint
  // says so and this form does not try to repeat it.
  const form = useForm<unknown>({
    fields: ["scheduledAt"],
    check: (values: Values) => ({ scheduledAt: rules.required(values.scheduledAt) }),
    success: t("scheduled"),
  });

  if (status === "Published") return null;

  return (
    <div className="flex w-full flex-col items-end gap-3 sm:w-auto">
      <div className="flex flex-wrap justify-end gap-3">
        <Button
          variant="outline"
          disabled={publishing.busy || form.busy || !hasPdf}
          title={hasPdf ? undefined : t("needPdf")}
          aria-expanded={open}
          onClick={() => { setOpen(!open); form.reset(); publishing.reset(); }}
        >
          {t("schedule")}
        </Button>
        <Button
          disabled={publishing.busy || form.busy || !hasPdf}
          title={hasPdf ? undefined : t("needPdf")}
          onClick={() => void publishing.run(() => api.post(`magazine/issues/${id}/publish`), t("published"), () => router.refresh())}
        >
          {publishing.busy ? common("loading") : t("publish")}
        </Button>
      </div>
      {!hasPdf ? <p className="text-[13px] text-suspended">{t("needPdf")}</p> : null}
      {publishing.failure && !open ? <Alert>{publishing.failure}</Alert> : null}
      {open ? (
        <form
          onSubmit={form.handle(async (values) => api.post(`magazine/issues/${id}/schedule`, { scheduledAt: values.scheduledAt }), () => {
            setOpen(false);
            router.refresh();
          })}
          className="flex w-full max-w-md flex-col gap-4 rounded-lg border border-line bg-surface p-5 shadow-card"
          noValidate
        >
          <h2 className="text-lg font-bold text-heading">{t("schedule")}</h2>
          <p className="text-sm text-ink-muted">{t("scheduleHint")}</p>
          <Field label={t("scheduledAt")} type="datetime-local" required {...form.field("scheduledAt")} />
          <FormFooter form={form} submit={t("schedule")} cancel={{ label: common("cancel"), onClick: () => setOpen(false) }} />
        </form>
      ) : null}
    </div>
  );
}
