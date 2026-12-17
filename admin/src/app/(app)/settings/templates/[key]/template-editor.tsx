"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { DraftStatus, useAction, useForm, type Values } from "@/components/form";
import { Alert, Button, Card, Field, Textarea } from "@/components/ui";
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

// Edit one email: the Arabic and English subject, body and button wording, a preview rendered with sample values, and
// a reset back to the standard text. The system owns the placeholders and the button's link.
//
// The API's own template rules are not mirrored here yet: they are being written now, and a mirror invented before
// they land would refuse values the API takes. Every field still carries a note, and whatever the API refuses lands
// under the field it named.
export function TemplateEditor({ template }: { template: EmailTemplate }) {
  const t = useTranslations("settings");
  const common = useTranslations("common");
  const router = useRouter();
  const formEl = useRef<HTMLFormElement>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const previewing = useAction();
  const resetting = useAction();

  const path = `notifications/templates/${encodeURIComponent(template.key)}`;

  const form = useForm<EmailTemplate>({
    // The API names its fields in PascalCase, the form in camelCase: both are listed so a refusal lands on the field
    // whichever way it comes back.
    fields: ["subjectAr", "subjectEn", "bodyAr", "bodyEn", "buttonAr", "buttonEn",
      "SubjectAr", "SubjectEn", "BodyAr", "BodyEn", "ButtonAr", "ButtonEn"],
    toField: {
      SubjectAr: "subjectAr", SubjectEn: "subjectEn", BodyAr: "bodyAr", BodyEn: "bodyEn",
      ButtonAr: "buttonAr", ButtonEn: "buttonEn",
    },
    success: t("saved"),
    autosave: true,
  });

  // The preview reads what is on screen, not what was last saved.
  const draft = (values: Values) => ({
    subjectAr: values.subjectAr ?? "",
    subjectEn: values.subjectEn ?? "",
    bodyAr: values.bodyAr ?? "",
    bodyEn: values.bodyEn ?? "",
    ...(template.hasButton ? { buttonAr: values.buttonAr ?? "", buttonEn: values.buttonEn ?? "" } : {}),
  });

  const onScreen = (): Values => {
    const out: Values = {};
    if (!formEl.current) return out;
    for (const [key, value] of new FormData(formEl.current).entries()) out[key] = typeof value === "string" ? value : "";
    return out;
  };

  return (
    <form
      ref={formEl}
      onSubmit={form.handle(async (values) => api.put<EmailTemplate>(path, draft(values)), () => router.refresh())}
      noValidate
      className="flex flex-col gap-6"
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={t("templates.arabic")}>
          <div className="grid gap-4">
            <Field label={t("templates.subject")} defaultValue={template.subjectAr} dir="rtl" hint={t("templates.subjectHint")}
              {...form.field("subjectAr")} />
            <Textarea label={t("templates.body")} defaultValue={template.bodyAr} dir="rtl" rows={10} hint={t("templates.bodyHint")}
              {...form.field("bodyAr")} />
            {template.hasButton ? (
              <Field label={t("templates.button")} defaultValue={template.buttonAr ?? ""} dir="rtl" hint={t("templates.buttonHint")}
                {...form.field("buttonAr")} />
            ) : null}
          </div>
        </Card>
        <Card title={t("templates.english")}>
          <div className="grid gap-4">
            <Field label={t("templates.subject")} defaultValue={template.subjectEn} dir="ltr" hint={t("templates.subjectHint")}
              {...form.field("subjectEn")} />
            <Textarea label={t("templates.body")} defaultValue={template.bodyEn} dir="ltr" rows={10} hint={t("templates.bodyHint")}
              {...form.field("bodyEn")} />
            {template.hasButton ? (
              <Field label={t("templates.button")} defaultValue={template.buttonEn ?? ""} dir="ltr" hint={t("templates.buttonHint")}
                {...form.field("buttonEn")} />
            ) : null}
          </div>
        </Card>
      </div>

      <p className="text-[13px] text-ink-muted">{t("templates.placeholders")}</p>

      <DraftStatus form={form} />
      {form.failure ? <Alert>{form.failure}</Alert> : null}
      {previewing.failure ? <Alert>{previewing.failure}</Alert> : null}
      {resetting.failure ? <Alert>{resetting.failure}</Alert> : null}

      <div className="flex flex-wrap justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={resetting.busy || form.busy}
          onClick={() => void resetting.run(() => api.post<EmailTemplate>(`${path}/reset`), t("templates.resetDone"), () => {
            setPreview(null);
            router.refresh();
          })}
        >
          {resetting.busy ? common("loading") : t("templates.reset")}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={previewing.busy || form.busy}
          onClick={() => void previewing.run(() => api.post<Preview>(`${path}/preview`, draft(onScreen())), null, (data) => {
            if (data) setPreview(data);
          })}
        >
          {previewing.busy ? common("loading") : t("templates.preview")}
        </Button>
        <Button type="submit" disabled={form.busy}>{form.busy ? common("loading") : t("save")}</Button>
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
