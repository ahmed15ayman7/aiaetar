"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

import { FileInput } from "@/components/file-input";
import { FormFooter, useForm, type Values } from "@/components/form";
import { Alert, Card, Field, FieldError } from "@/components/ui";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api";
import { focusFirst } from "@/lib/form-errors";
import * as rules from "@/lib/rules";
import { sourceFields } from "../../../documents/document-kinds";
import { uploadSource } from "../../../documents/upload-source";

export type Current = {
  holderName: string; holderNameAr?: string | null; programTitle?: string | null; programTitleAr?: string | null;
  hours?: number | null; startDate?: string | null; endDate?: string | null;
  sourceFileId?: string | null; sourceFileArId?: string | null;
};

const REASONS = ["name", "program", "date", "other"];

export function CorrectionForm({ id, current }: { id: string; current: Current }) {
  const t = useTranslations("correction");
  const doc = useTranslations("document");
  const common = useTranslations("common");
  // A certificate uploaded as a file is corrected in that file: every language it has needs its new one.
  const replaced = [...sourceFields].reverse().filter((field) => current[field]);
  const v = useTranslations("validation");
  const toast = useToast();
  const router = useRouter();

  const form = useForm<unknown>({
    fields: ["holderName", "holderNameAr", "programTitle", "programTitleAr", "hours", "startDate", "endDate", "reason", "supportingDocumentFileId", "supportingDocumentRef"],
    check: (values: Values) => ({
      holderNameAr: rules.first(rules.required(values.holderNameAr), rules.maxLength(values.holderNameAr, 200)),
      holderName: rules.first(rules.required(values.holderName), rules.maxLength(values.holderName, 200)),
      programTitleAr: rules.maxLength(values.programTitleAr, 200),
      programTitle: rules.maxLength(values.programTitle, 200),
      hours: rules.range(values.hours, 1, 2000),
      endDate: rules.endBeforeStart(values.startDate, values.endDate),
      reasonType: rules.required(values.reasonType),
      reason: rules.first(rules.required(values.reason), rules.maxLength(values.reason, 900)),
      documentRef: rules.maxLength(values.documentRef, 200),
      // The old form enforced this box with the browser's own required check; it is a confirmation for the person
      // signing the correction, not a rule the API states, so it is kept here and said so.
      ack: values.ack ? null : { key: "confirmNotice" },
    }),
    success: t("sent"),
  });

  // Only what the officer changed is sent: the backend keeps whatever arrives as null, so an untouched field must
  // stay null rather than being written back.
  const changed = (values: Values, key: string) => {
    const next = (values[key] ?? "").trim() || null;
    const was = current[key as keyof Current];
    const now = was == null ? null : String(was);
    return next === now ? null : next;
  };

  return (
    <Card>
      <form
        onSubmit={form.handle(async (values, data) => {
          const file = data.get("file");
          // A file is not a text value, so it is the one field the shared checks cannot see: it is refused here, in
          // the same place and the same words as every other required field.
          const missing = [...replaced, "file"].filter((name) => { const f = data.get(name); return !(f instanceof File) || f.size === 0; });
          if (missing.length || !(file instanceof File)) {
            const errors = Object.fromEntries(missing.map((name) => [name, v("required")]));
            form.setErrors(errors);
            focusFirst(errors);
            toast(v("checkFields"), "error");
            return null;
          }
          const upload = new FormData();
          upload.set("file", file);
          const stored = await api.upload<{ id: string }>("certificates/files", upload);
          if (!stored.success || !stored.data) return stored;
          const sources: Record<string, string> = {};
          for (const field of replaced) {
            const source = await uploadSource(data.get(field) as File, "certificates/files");
            if (!("id" in source)) {
              const message = "problem" in source ? doc(source.problem) : source.message ?? common("error");
              form.setErrors({ [field]: message });
              focusFirst({ [field]: message });
              toast(message, "error");
              return null;
            }
            sources[field] = source.id;
          }
          const hours = changed(values, "hours");
          return api.post(`certificates/${id}/corrections`, {
            holderName: changed(values, "holderName"),
            holderNameAr: changed(values, "holderNameAr"),
            programTitle: changed(values, "programTitle"),
            programTitleAr: changed(values, "programTitleAr"),
            hours: hours ? Number(hours) : null,
            startDate: changed(values, "startDate"),
            endDate: changed(values, "endDate"),
            reason: `${t(`reasonType.${values.reasonType}`)}: ${(values.reason ?? "").trim()}`,
            supportingDocumentFileId: stored.data.id,
            ...sources,
            supportingDocumentRef: changed(values, "documentRef"),
          });
        }, () => router.push(`/certificates/${id}`))}
        className="flex max-w-2xl flex-col gap-5"
        noValidate
      >
        <Alert tone="warning">{t("notice")}</Alert>
        <h2 className="text-lg font-bold text-heading">{t("details")}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("holderNameAr")} defaultValue={current.holderNameAr ?? ""} required maxLength={200} hint={t("holderNameArHint")} {...form.field("holderNameAr")} />
          <Field label={t("holderName")} defaultValue={current.holderName} required maxLength={200} dir="ltr" hint={t("holderNameHint")} {...form.field("holderName")} />
          <Field label={t("programTitleAr")} defaultValue={current.programTitleAr ?? ""} maxLength={200} hint={t("programTitleArHint")} {...form.field("programTitleAr")} />
          <Field label={t("programTitle")} defaultValue={current.programTitle ?? ""} maxLength={200} dir="ltr" hint={t("programTitleHint")} {...form.field("programTitle")} />
          <Field type="number" min={1} max={2000} label={t("hours")} defaultValue={current.hours ?? ""} hint={t("hoursHint")} {...form.field("hours")} />
          <div className="grid grid-cols-2 gap-4">
            <Field type="date" label={t("startDate")} defaultValue={current.startDate ?? ""} hint={t("startDateHint")} {...form.field("startDate")} />
            <Field type="date" label={t("endDate")} defaultValue={current.endDate ?? ""} hint={t("endDateHint")} {...form.field("endDate")} />
          </div>
        </div>

        {replaced.length ? (
          <>
            <h2 className="text-lg font-bold text-heading">{t("files")}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {replaced.map((field) => (
                <label key={field} className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-ink">{doc(field)}</span>
                  <FileInput id={`f-${field}`} name={field} accept="application/pdf" aria-invalid={form.errors[field] ? true : undefined} aria-describedby={form.errors[field] ? `f-${field}-error` : undefined} className="text-sm" />
                  <FieldError name={field} error={form.errors[field]} />
                </label>
              ))}
            </div>
          </>
        ) : null}

        <h2 className="text-lg font-bold text-heading">{t("reason")}</h2>
        <div
          role="radiogroup"
          aria-invalid={form.errors.reasonType ? true : undefined}
          aria-describedby={form.errors.reasonType ? "f-reasonType-error" : undefined}
          className="flex flex-wrap gap-2"
        >
          {REASONS.map((r) => (
            <label key={r} className="cursor-pointer rounded-full border border-line-strong px-3 py-1 text-sm text-ink has-[:checked]:border-navy has-[:checked]:bg-navy has-[:checked]:text-on-navy">
              <input type="radio" name="reasonType" id={r === REASONS[0] ? "f-reasonType" : undefined} value={r} className="sr-only" onBlur={form.field("reasonType").onBlur} />
              {t(`reasonType.${r}`)}
            </label>
          ))}
        </div>
        <FieldError name="reasonType" error={form.errors.reasonType} />
        <Field label={t("reasonDetails")} required maxLength={900} hint={t("reasonDetailsHint")} {...form.field("reason")} />
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-ink">{t("document")}</span>
          <FileInput
            id="f-file"
            name="file"
            accept=".jpg,.jpeg,.png,.pdf"
            aria-invalid={form.errors.file ? true : undefined}
            aria-describedby={form.errors.file ? "f-file-error" : "f-file-hint"}
            className="text-sm"
          />
          {form.errors.file ? (
            <span id="f-file-error" className="text-[13px] text-revoked">{form.errors.file}</span>
          ) : (
            <span id="f-file-hint" className="text-[13px] text-ink-muted">{t("documentHint")}</span>
          )}
        </label>
        <Field label={t("documentRef")} maxLength={200} hint={t("documentRefHint")} {...form.field("documentRef")} />
        <div className="flex flex-col gap-1.5">
          <label className="flex items-start gap-2 text-sm text-ink">
            <input
              type="checkbox"
              id="f-ack"
              name="ack"
              className="mt-1"
              onBlur={form.field("ack").onBlur}
              aria-invalid={form.errors.ack ? true : undefined}
              aria-describedby={form.errors.ack ? "f-ack-error" : undefined}
            />
            {t("ack")}
          </label>
          <FieldError name="ack" error={form.errors.ack} />
        </div>

        <FormFooter form={form} submit={t("send")} cancel={{ label: common("back"), onClick: () => router.back() }} />
      </form>
    </Card>
  );
}
