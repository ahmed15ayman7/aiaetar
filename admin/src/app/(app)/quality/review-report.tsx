"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

import { FormFooter, useForm, type Values } from "@/components/form";
import { Field } from "@/components/ui";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";

// Closing a report from the public verification page: a note of what was found, recorded against the officer.
// ReviewVerificationReportDtoValidator caps the note at 1000 characters and does not require it.
export function ReviewReport({ id, reviewed }: { id: string; reviewed: boolean }) {
  const t = useTranslations("quality");
  const router = useRouter();

  const check = (values: Values): Record<string, rules.RuleError> => ({
    note: rules.maxLength(values.note, 1000),
  });

  const form = useForm<unknown>({ fields: ["note"], check, success: t("reviewed") });

  return (
    <form
      className="flex flex-col gap-3 rounded-lg border border-line p-4"
      noValidate
      onSubmit={form.handle(async (values) => {
        const result = await api.post(`verification/reports/${id}/review`, { note: (values.note ?? "").trim() || null });
        if (result.success) router.refresh();
        return result;
      })}
    >
      <Field label={t("reviewNote")} hint={t("reviewNoteHint")} {...form.field("note")} />
      <FormFooter form={form} submit={reviewed ? t("reviewAgain") : t("review")} />
    </form>
  );
}
