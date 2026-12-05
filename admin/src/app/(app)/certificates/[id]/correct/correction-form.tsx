"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Alert, Button, Card, Field } from "@/components/ui";
import { api } from "@/lib/api";

export type Current = {
  holderName: string; holderNameAr?: string | null; programTitle?: string | null; programTitleAr?: string | null;
  hours?: number | null; startDate?: string | null; endDate?: string | null;
};

const REASONS = ["name", "program", "date", "other"];

export function CorrectionForm({ id, current }: { id: string; current: Current }) {
  const t = useTranslations("correction");
  const common = useTranslations("common");
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (k: string) => String(form.get(k) ?? "").trim() || null;
    // The backend keeps whatever comes as null, so only what the officer changed is sent (and checked again).
    const changed = (k: keyof Current) => (text(k) === (current[k] == null ? null : String(current[k])) ? null : text(k));
    setBusy(true);
    setError(null);
    // The supporting document goes first; the correction carries its id.
    const upload = new FormData();
    upload.set("file", form.get("file") as File);
    const file = await api.upload<{ id: string }>("certificates/files", upload);
    const result = file.data
      ? await api.post(`certificates/${id}/corrections`, {
          holderName: changed("holderName"),
          holderNameAr: changed("holderNameAr"),
          programTitle: changed("programTitle"),
          programTitleAr: changed("programTitleAr"),
          hours: changed("hours") ? Number(changed("hours")) : null,
          startDate: changed("startDate"),
          endDate: changed("endDate"),
          reason: `${t(`reasonType.${form.get("reasonType")}`)}: ${text("reason")}`,
          supportingDocumentFileId: file.data.id,
          supportingDocumentRef: text("documentRef"),
        })
      : file;
    setBusy(false);
    if (result.success) return router.push(`/certificates/${id}`);
    setError(Object.values(result.errors ?? {}).flat()[0] ?? result.message ?? common("error"));
  }

  return (
    <Card>
      <form onSubmit={submit} className="flex max-w-2xl flex-col gap-5">
        <Alert tone="warning">{t("notice")}</Alert>
        <h2 className="text-lg font-bold text-heading">{t("details")}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field name="holderNameAr" label={t("holderNameAr")} defaultValue={current.holderNameAr ?? ""} required maxLength={200} />
          <Field name="holderName" label={t("holderName")} defaultValue={current.holderName} required maxLength={200} dir="ltr" />
          <Field name="programTitleAr" label={t("programTitleAr")} defaultValue={current.programTitleAr ?? ""} maxLength={200} />
          <Field name="programTitle" label={t("programTitle")} defaultValue={current.programTitle ?? ""} maxLength={200} dir="ltr" />
          <Field name="hours" type="number" min={1} max={2000} label={t("hours")} defaultValue={current.hours ?? ""} />
          <div className="grid grid-cols-2 gap-4">
            <Field name="startDate" type="date" label={t("startDate")} defaultValue={current.startDate ?? ""} />
            <Field name="endDate" type="date" label={t("endDate")} defaultValue={current.endDate ?? ""} />
          </div>
        </div>

        <h2 className="text-lg font-bold text-heading">{t("reason")}</h2>
        <div className="flex flex-wrap gap-2" role="radiogroup">
          {REASONS.map((r) => (
            <label key={r} className="cursor-pointer rounded-full border border-line-strong px-3 py-1 text-sm text-ink has-[:checked]:border-navy has-[:checked]:bg-navy has-[:checked]:text-on-navy">
              <input type="radio" name="reasonType" value={r} required className="sr-only" />
              {t(`reasonType.${r}`)}
            </label>
          ))}
        </div>
        <Field name="reason" label={t("reasonDetails")} required maxLength={900} />
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-ink">{t("document")}</span>
          <input type="file" name="file" required accept=".jpg,.jpeg,.png,.pdf" className="text-sm" />
          <span className="text-[13px] text-ink-muted">{t("documentHint")}</span>
        </label>
        <Field name="documentRef" label={t("documentRef")} maxLength={200} />
        <label className="flex items-start gap-2 text-sm text-ink">
          <input type="checkbox" required className="mt-1" />
          {t("ack")}
        </label>

        {error ? <Alert>{error}</Alert> : null}
        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => router.back()}>{common("back")}</Button>
          <Button type="submit" disabled={busy}>{busy ? common("loading") : t("send")}</Button>
        </div>
      </form>
    </Card>
  );
}
