"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { FormFooter, useForm, type Values } from "@/components/form";
import { Alert, Field } from "./ui";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";

// Choosing a password from an emailed link (invitation or reset). The backend checks the token and the rules.
export function PasswordForm({ userId, token }: { userId?: string; token?: string }) {
  const t = useTranslations("auth");
  const [done, setDone] = useState<string | null>(null);

  // ResetPasswordDtoValidator: at least 12 characters and at most 128. The confirm field never reaches the API; it is
  // there so a mistyped password is caught before the link is spent.
  function check(values: Values): Record<string, rules.RuleError> {
    const password = values.newPassword ?? "";
    return {
      newPassword: rules.first(
        rules.required(password),
        password && password.length < 12 ? { key: "passwordTooShort", values: { min: 12 } } : null,
        rules.maxLength(password, 128),
      ),
      confirm: values.confirm === password ? null : { key: "passwordsDiffer" },
    };
  }

  const form = useForm<unknown>({ fields: ["newPassword"], check, success: t("passwordSaved") });

  if (!userId || !token) return <Alert>{t("invalidLink")}</Alert>;

  if (done !== null)
    return (
      <div className="flex flex-col gap-4">
        <Alert tone="success">{done}</Alert>
        <Link href="/login" className="text-sm text-accent-ink underline">{t("toSignIn")}</Link>
      </div>
    );

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={form.handle(async (values) => {
        const result = await api.post("auth/reset-password", { userId, token, newPassword: values.newPassword });
        if (result.success) setDone(result.message ?? t("passwordSaved"));
        return result;
      })}
    >
      <Field type="password" label={t("newPassword")} hint={t("passwordRule")} required autoComplete="new-password" dir="ltr" {...form.field("newPassword")} />
      <Field type="password" label={t("confirmPassword")} hint={t("confirmHint")} required autoComplete="new-password" dir="ltr" {...form.field("confirm")} />
      <FormFooter form={form} submit={t("savePassword")} className="flex justify-end gap-3" />
    </form>
  );
}
