"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Alert, Button, Card } from "@/components/ui";
import { api } from "@/lib/api";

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

const input = "h-11 w-full rounded-md border border-line-strong bg-field px-3 text-[15px] text-ink";

// The institute's settings, read and saved through /api/v1/settings. The API validates every field and names the one
// it refused, so a field error is shown on the field itself rather than as one message at the bottom.
export function SettingsForm({ settings }: { settings: SystemSettings }) {
  const t = useTranslations("settings");
  const common = useTranslations("common");
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();

    setBusy(true);
    setErrors({});
    setSaved(false);
    setFailure(null);

    const result = await api.put<SystemSettings>("settings", {
      instituteNameAr: text("instituteNameAr"),
      instituteNameEn: text("instituteNameEn"),
      contactEmail: text("contactEmail"),
      verificationBaseUrl: text("verificationBaseUrl"),
      sessionMinutes: Number(text("sessionMinutes")),
      extra: settings.extra ?? {},
    });

    setBusy(false);
    if (!result.success) {
      const fieldErrors = Object.fromEntries(
        Object.entries(result.errors ?? {}).map(([field, messages]) => [field.charAt(0).toLowerCase() + field.slice(1), messages[0]]),
      );
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) setFailure(result.message ?? common("error"));
      return;
    }

    setSaved(true);
    router.refresh();
  }

  const row = (name: keyof typeof labels, props: { dir?: "rtl" | "ltr"; type?: string; hint?: string }) => (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold text-ink">{labels[name]}</span>
      <input
        name={name}
        defaultValue={String(settings[name] ?? "")}
        dir={props.dir}
        type={props.type ?? "text"}
        className={`${input} ${errors[name] ? "border-revoked" : ""}`}
        aria-invalid={errors[name] ? true : undefined}
      />
      {errors[name] ? (
        <span className="text-[13px] text-revoked">{errors[name]}</span>
      ) : props.hint ? (
        <span className="text-[13px] text-ink-muted">{props.hint}</span>
      ) : null}
    </label>
  );

  const labels = {
    instituteNameAr: t("orgName"),
    instituteNameEn: t("orgNameEn"),
    contactEmail: t("contactEmail"),
    verificationBaseUrl: t("verifyBase"),
    sessionMinutes: t("sessionMinutes"),
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6">
      {settings.isStored ? null : <Alert tone="info">{t("defaultsInUse")}</Alert>}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={t("identity")}>
          <div className="grid gap-4">
            {row("instituteNameAr", { dir: "rtl" })}
            {row("instituteNameEn", { dir: "ltr" })}
            {row("contactEmail", { dir: "ltr", type: "email" })}
          </div>
        </Card>
        <Card title={t("defaults")}>
          <div className="grid gap-4">
            {row("verificationBaseUrl", { dir: "ltr", hint: t("verifyBaseHint") })}
            {row("sessionMinutes", { dir: "ltr", type: "number", hint: t("sessionHint") })}
          </div>
        </Card>
      </div>
      {failure ? <Alert>{failure}</Alert> : null}
      {saved ? <Alert tone="success">{t("saved")}</Alert> : null}
      <div className="flex justify-end">
        <Button type="submit" disabled={busy}>{busy ? t("saving") : t("save")}</Button>
      </div>
    </form>
  );
}
