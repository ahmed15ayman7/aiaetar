"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { FormFooter, useAction, useForm, type Values } from "@/components/form";
import { Alert, Button, Field, Select } from "@/components/ui";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";

// Every quarter of an hour in the day.
const TIMES = Array.from({ length: 96 }, (_, i) => `${String(Math.floor(i / 4)).padStart(2, "0")}:${String((i % 4) * 15).padStart(2, "0")}`);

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
    toField: { scheduledAt: "scheduledDay" },
    check: (values: Values) => ({ scheduledDay: rules.required(values.scheduledDay) }),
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
          onSubmit={form.handle(async (values) => api.post(`magazine/issues/${id}/schedule`, { scheduledAt: `${values.scheduledDay}T${values.scheduledTime}` }), () => {
            setOpen(false);
            router.refresh();
          })}
          className="flex w-full max-w-md flex-col gap-4 rounded-lg border border-line bg-surface p-5 shadow-card"
          noValidate
        >
          <h2 className="text-lg font-bold text-heading">{t("schedule")}</h2>
          <p className="text-sm text-ink-muted">{t("scheduleHint")}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("scheduledAt")} type="date" required {...form.field("scheduledDay")} />
            <Select label={t("scheduledTime")} defaultValue="09:00" {...form.field("scheduledTime")}>
              {TIMES.map((time) => <option key={time}>{time}</option>)}
            </Select>
          </div>
          <FormFooter form={form} submit={t("schedule")} cancel={{ label: common("cancel"), onClick: () => setOpen(false) }} />
        </form>
      ) : null}
    </div>
  );
}
