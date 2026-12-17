"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

import { FormFooter, useForm, type Values } from "@/components/form";
import { Select, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";

const DECISIONS = ["InReview", "Accepted", "RevisionsRequested", "Rejected"];

// The editorial decision, with its note. Every change is appended to the submission's trail, and the writer sees the
// stage and the note behind their private link.
export function SubmissionDecide({ id, status }: { id: string; status: string }) {
  const t = useTranslations("journal.submission");
  const journal = useTranslations("journal");
  const router = useRouter();

  // DecideSubmissionDto: the note is optional and capped at 2000 characters.
  const check = (values: Values): Record<string, rules.RuleError> => ({ note: rules.maxLength(values.note, 2000) });
  const form = useForm<unknown>({ fields: ["note", "status"], check, success: t("decided") });

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={form.handle(async (values) => {
        const result = await api.post(`magazine/submissions/${id}/decide`, {
          status: values.status ?? "",
          note: (values.note ?? "").trim() || null,
        });
        if (result.success) router.refresh();
        return result;
      })}
    >
      <Select name="status" label={t("decision")} hint={t("decisionHint")} defaultValue={status === "Received" ? "InReview" : "Accepted"}>
        {DECISIONS.map((s) => <option key={s} value={s}>{journal(`status.${s}`)}</option>)}
      </Select>
      <Textarea label={t("note")} hint={t("noteHint")} maxLength={2000} {...form.field("note")} />
      <FormFooter form={form} submit={t("decide")} className="flex justify-end gap-3" />
    </form>
  );
}

// An accepted piece goes into an issue: the backend creates the article from it and links the two.
export function SubmissionSchedule({ id, issues }: { id: string; issues: { id: string; label: string }[] }) {
  const t = useTranslations("journal.submission");
  const router = useRouter();

  const check = (values: Values): Record<string, rules.RuleError> => ({ issueId: rules.required(values.issueId) });
  const form = useForm<unknown>({ fields: ["issueId"], check, success: t("scheduled") });

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={form.handle(async (values) => {
        const result = await api.post(`magazine/submissions/${id}/schedule`, { issueId: values.issueId ?? "" });
        if (result.success) router.refresh();
        return result;
      })}
    >
      <Select label={t("issue")} hint={t("issueHint")} required defaultValue="" {...form.field("issueId")}>
        <option value="" disabled>{t("chooseIssue")}</option>
        {issues.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
      </Select>
      <FormFooter form={form} submit={t("schedule")} className="flex justify-end gap-3" />
    </form>
  );
}
