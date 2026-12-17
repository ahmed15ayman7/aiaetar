"use client";

import { useTranslations } from "next-intl";

import { FormFooter, useForm, type Result, type Values } from "@/components/form";
import { Field, TextareaField } from "@/components/ui/field";
import * as rules from "@/lib/rules";

// The public contact form. Its rules are the ones app/api/contact/route.ts already states: every field required, the
// same four size caps, and the same email expression. The form used to carry its own stricter minimums (2, 7 and 10
// characters) which the route does not have, so a one-word name was refused here and accepted there.
export function ContactForm() {
  const t = useTranslations("contact");
  const form = useForm<{ id: string }>({
    fields: ["name", "email", "phone", "message"],
    check: (values: Values) => ({
      name: rules.first(rules.required(values.name), rules.maxLength(values.name, 120)),
      email: rules.first(rules.required(values.email), rules.email(values.email), rules.maxLength(values.email, 200)),
      phone: rules.first(rules.required(values.phone), rules.maxLength(values.phone, 40)),
      message: rules.first(rules.required(values.message), rules.maxLength(values.message, 4000)),
    }),
    success: t("success"),
  });

  return (
    <form
      onSubmit={form.handle(async (values) => {
        // The route answers { error } rather than the system's envelope, so its answer is adapted here: whatever it
        // says is shown as it said it, and a network failure is still a message rather than a silent no-op.
        try {
          const response = await fetch("/api/contact", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(values),
          });
          const body = (await response.json().catch(() => null)) as { error?: string; ok?: boolean } | null;
          if (!response.ok) return { ok: false, message: body?.error ?? null };
          return { ok: true } as Result<{ id: string }>;
        } catch {
          return { ok: false, message: null };
        }
      }, () => form.reset())}
      className="glass-panel space-y-5 rounded-2xl p-6 sm:p-8"
      noValidate
    >
      <Field
        autoComplete="name"
        className="border-[#b98251]/40 bg-white/5 text-white"
        label={t("name")}
        hint={t("nameHint")}
        {...form.field("name")}
      />
      <Field
        type="email"
        autoComplete="email"
        className="border-[#b98251]/40 bg-white/5 text-white"
        label={t("email")}
        hint={t("emailHint")}
        {...form.field("email")}
      />
      <Field
        type="tel"
        autoComplete="tel"
        className="border-[#b98251]/40 bg-white/5 text-white"
        label={t("phone")}
        hint={t("phoneHint")}
        {...form.field("phone")}
      />
      <TextareaField
        rows={5}
        className="border-[#b98251]/40 bg-white/5 text-white"
        label={t("message")}
        hint={t("messageHint")}
        {...form.field("message")}
      />
      <FormFooter form={form} submit={t("submit")} className="flex justify-end" />
    </form>
  );
}
