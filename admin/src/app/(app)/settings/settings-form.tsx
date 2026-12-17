"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

import { FormFooter, useForm, type Values } from "@/components/form";
import { Alert, Card, Field } from "@/components/ui";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";

export type SystemSettings = {
  instituteNameAr: string;
  instituteNameEn: string;
  contactEmail: string;
  verificationBaseUrl: string;
  sessionMinutes: number;
  extra?: Record<string, string>;
  isStored: boolean;
  updatedAt?: string | null;
};

// The institute's settings, read and saved through /api/v1/settings. The API validates every field and names the one
// it refused, so a field error is shown on the field itself rather than as one message at the bottom.
export function SettingsForm({ settings }: { settings: SystemSettings }) {
  const t = useTranslations("settings");
  const router = useRouter();

  const form = useForm<SystemSettings>({
    // The API names its fields in PascalCase and the form names them in camelCase; both spellings are listed so a
    // refusal lands on the field whichever way it comes back, and `extra` is left out because it has no input.
    fields: [
      "instituteNameAr", "instituteNameEn", "contactEmail", "verificationBaseUrl", "sessionMinutes",
      "InstituteNameAr", "InstituteNameEn", "ContactEmail", "VerificationBaseUrl", "SessionMinutes",
    ],
    toField: {
      InstituteNameAr: "instituteNameAr", InstituteNameEn: "instituteNameEn", ContactEmail: "contactEmail",
      VerificationBaseUrl: "verificationBaseUrl", SessionMinutes: "sessionMinutes",
    },
    // UpdateSystemSettingsDtoValidator, field for field.
    check: (values: Values) => {
      const minutes = Number(values.sessionMinutes);
      const inRange = minutes >= rules.sessionMinutes.min && minutes <= rules.sessionMinutes.max;
      return {
        instituteNameAr: rules.first(rules.required(values.instituteNameAr), rules.maxLength(values.instituteNameAr, 200)),
        instituteNameEn: rules.first(rules.required(values.instituteNameEn), rules.maxLength(values.instituteNameEn, 200)),
        contactEmail: rules.first(rules.required(values.contactEmail), rules.email(values.contactEmail), rules.maxLength(values.contactEmail, 256)),
        verificationBaseUrl: rules.first(rules.required(values.verificationBaseUrl), rules.maxLength(values.verificationBaseUrl, 512), rules.httpsUrl(values.verificationBaseUrl)),
        sessionMinutes: inRange ? null : { key: "sessionMinutes", values: { min: rules.sessionMinutes.min, max: rules.sessionMinutes.max } },
      };
    },
    success: t("saved"),
    autosave: true,
  });

  return (
    <form
      onSubmit={form.handle(async (values) => api.put<SystemSettings>("settings", {
        instituteNameAr: (values.instituteNameAr ?? "").trim(),
        instituteNameEn: (values.instituteNameEn ?? "").trim(),
        contactEmail: (values.contactEmail ?? "").trim(),
        verificationBaseUrl: (values.verificationBaseUrl ?? "").trim(),
        sessionMinutes: Number(values.sessionMinutes),
        extra: settings.extra ?? {},
      }), () => router.refresh())}
      noValidate
      className="flex flex-col gap-6"
    >
      {settings.isStored ? null : <Alert tone="info">{t("defaultsInUse")}</Alert>}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={t("identity")}>
          <div className="grid gap-4">
            <Field label={t("orgName")} defaultValue={settings.instituteNameAr} dir="rtl" required maxLength={200}
              hint={t("orgNameHint")} {...form.field("instituteNameAr")} />
            <Field label={t("orgNameEn")} defaultValue={settings.instituteNameEn} dir="ltr" required maxLength={200}
              hint={t("orgNameEnHint")} {...form.field("instituteNameEn")} />
            <Field type="email" label={t("contactEmail")} defaultValue={settings.contactEmail} dir="ltr" required maxLength={256}
              hint={t("contactEmailHint")} {...form.field("contactEmail")} />
          </div>
        </Card>
        <Card title={t("defaults")}>
          <div className="grid gap-4">
            <Field label={t("verifyBase")} defaultValue={settings.verificationBaseUrl} dir="ltr" required maxLength={512}
              hint={t("verifyBaseHint")} {...form.field("verificationBaseUrl")} />
            <Field type="number" label={t("sessionMinutes")} defaultValue={String(settings.sessionMinutes)} dir="ltr"
              min={rules.sessionMinutes.min} max={rules.sessionMinutes.max}
              hint={t("sessionHint")} {...form.field("sessionMinutes")} />
          </div>
        </Card>
      </div>
      <FormFooter form={form} submit={t("save")} />
    </form>
  );
}
