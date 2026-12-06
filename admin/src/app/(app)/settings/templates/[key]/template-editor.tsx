"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Alert, Button, Card } from "@/components/ui";
import { api } from "@/lib/api";

export type EmailTemplate = {
  key: string;
  name: string;
  subjectAr: string;
  subjectEn: string;
  bodyAr: string;
  bodyEn: string;
  buttonAr?: string | null;
  buttonEn?: string | null;
  hasButton: boolean;
  placeholders?: string[];
};

type Preview = { subject: string; html: string; text: string };

const input = "h-11 w-full rounded-md border border-line-strong bg-field px-3 text-[15px] text-ink";
const area = "min-h-40 w-full rounded-md border border-line-strong bg-field px-3 py-2 text-[15px] leading-6 text-ink";

// Edit one email: the Arabic and English subject, body and button wording, a preview rendered with sample values, and
// a reset back to the standard text. The system owns the placeholders and the button's link.
export function TemplateEditor({ template }: { template: EmailTemplate }) {
  const t = useTranslations("settings");
  const common = useTranslations("common");
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);

  function draft(form: HTMLFormElement) {
    const data = new FormData(form);
    const text = (name: string) => String(data.get(name) ?? "");
    return {
      subjectAr: text("subjectAr"),
      subjectEn: text("subjectEn"),
      bodyAr: text("bodyAr"),
      bodyEn: text("bodyEn"),
      ...(template.hasButton ? { buttonAr: text("buttonAr"), buttonEn: text("buttonEn") } : {}),
    };
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError(null);
    setSaved(false);
    const result = await api.put<EmailTemplate>(`notifications/templates/${encodeURIComponent(template.key)}`, draft(form));
    setBusy(false);
    if (!result.success) return setError(Object.values(result.errors ?? {}).flat()[0] ?? result.message ?? common("error"));
    setSaved(true);
    router.refresh();
  }

  async function showPreview(event: React.MouseEvent<HTMLButtonElement>) {
    const form = event.currentTarget.form;
    if (!form) return;
    setBusy(true);
    setError(null);
    const result = await api.post<Preview>(`notifications/templates/${encodeURIComponent(template.key)}/preview`, draft(form));
    setBusy(false);
    if (!result.success || !result.data) return setError(result.message ?? common("error"));
    setPreview(result.data);
  }

  async function reset() {
    setBusy(true);
    setError(null);
    setSaved(false);
    const result = await api.post<EmailTemplate>(`notifications/templates/${encodeURIComponent(template.key)}/reset`);
    setBusy(false);
    if (!result.success) return setError(result.message ?? common("error"));
    setPreview(null);
    router.refresh();
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={t("templates.arabic")}>
          <div className="grid gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-ink">{t("templates.subject")}</span>
              <input name="subjectAr" defaultValue={template.subjectAr} dir="rtl" className={input} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-ink">{t("templates.body")}</span>
              <textarea name="bodyAr" defaultValue={template.bodyAr} dir="rtl" rows={10} className={area} />
            </label>
            {template.hasButton ? (
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-ink">{t("templates.button")}</span>
                <input name="buttonAr" defaultValue={template.buttonAr ?? ""} dir="rtl" className={input} />
              </label>
            ) : null}
          </div>
        </Card>
        <Card title={t("templates.english")}>
          <div className="grid gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-ink">{t("templates.subject")}</span>
              <input name="subjectEn" defaultValue={template.subjectEn} dir="ltr" className={input} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-ink">{t("templates.body")}</span>
              <textarea name="bodyEn" defaultValue={template.bodyEn} dir="ltr" rows={10} className={area} />
            </label>
            {template.hasButton ? (
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-ink">{t("templates.button")}</span>
                <input name="buttonEn" defaultValue={template.buttonEn ?? ""} dir="ltr" className={input} />
              </label>
            ) : null}
          </div>
        </Card>
      </div>

      <p className="text-[13px] text-ink-muted">{t("templates.placeholders")}</p>

      {error ? <Alert>{error}</Alert> : null}
      {saved ? <Alert tone="success">{t("saved")}</Alert> : null}

      <div className="flex flex-wrap justify-end gap-3">
        <Button type="button" variant="outline" onClick={reset} disabled={busy}>{t("templates.reset")}</Button>
        <Button type="button" variant="outline" onClick={showPreview} disabled={busy}>{t("templates.preview")}</Button>
        <Button type="submit" disabled={busy}>{busy ? t("saving") : t("save")}</Button>
      </div>

      {preview ? (
        <Card title={t("templates.previewTitle")}>
          <div className="flex flex-col gap-3">
            <p className="text-sm text-ink-muted">{t("templates.subject")}: <span className="text-ink">{preview.subject}</span></p>
            <iframe title={t("templates.previewTitle")} srcDoc={preview.html} sandbox="" className="h-[520px] w-full rounded-md border border-line bg-white" />
          </div>
        </Card>
      ) : null}
    </form>
  );
}
