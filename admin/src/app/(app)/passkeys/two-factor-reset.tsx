"use client";

import { Smartphone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";

import { FormFooter, useForm, type Values } from "@/components/form";
import { Button, Field } from "@/components/ui";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";

// A new phone: proven with the current app's code or a recovery code (ResetTwoFactorDtoValidator: 32 characters at
// most), then straight to enrolling the new phone. Other sessions are signed out by the API.
export function TwoFactorReset() {
  const t = useTranslations("passkeys");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const idPrefix = useId();
  const check = (values: Values): Record<string, rules.RuleError> => ({
    code: rules.first(rules.required(values.code), rules.maxLength(values.code, 32)),
  });
  const form = useForm<null>({ idPrefix, fields: ["code"], check, success: t("resetDone") });

  return open ? (
    <form noValidate className="flex flex-col gap-4"
      onSubmit={form.handle((values) => api.post<null>("auth/2fa/reset", { code: values.code?.trim() }), () => router.push("/two-factor"))}>
      <Field label={t("resetCode")} hint={t("resetHint")} required maxLength={32} autoComplete="one-time-code" dir="ltr" {...form.field("code")} />
      <FormFooter form={form} submit={t("resetSubmit")} cancel={{ label: t("cancel"), onClick: () => setOpen(false) }} />
    </form>
  ) : (
    <div><Button variant="outline" onClick={() => { form.reset(); setOpen(true); }}><Smartphone size={16} aria-hidden />{t("reset")}</Button></div>
  );
}
