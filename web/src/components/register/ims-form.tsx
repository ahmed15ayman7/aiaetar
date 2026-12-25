"use client";

import { CheckCircle2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { FormFooter, useForm, type Values } from "@/components/form";
import { Field, TextareaField } from "@/components/ui/field";
import { limits, registrationMessage } from "@/lib/ims-registration";
import * as rules from "@/lib/rules";

const input = "h-11 border-[#b98251]/40 bg-white/5 text-white";

export function ImsForm() {
  const t = useTranslations("ims.form");
  const [sent, setSent] = useState(false);
  const form = useForm<null>({
    fields: ["name", "email", "phone", "country", "jobTitle", "employer", "notes"],
    check: (values: Values) => ({
      name: rules.first(rules.required(values.name), rules.maxLength(values.name, 120)),
      email: rules.first(rules.required(values.email), rules.email(values.email), rules.maxLength(values.email, 200)),
      phone: rules.first(rules.required(values.phone), rules.maxLength(values.phone, 40)),
      country: rules.first(rules.required(values.country), rules.maxLength(values.country, limits.country)),
      jobTitle: rules.first(rules.required(values.jobTitle), rules.maxLength(values.jobTitle, limits.jobTitle)),
      employer: rules.maxLength(values.employer, limits.employer),
      notes: rules.maxLength(values.notes, limits.notes),
    }),
    success: null,
  });

  if (sent)
    return (
      <div role="status" className="glass-panel rounded-2xl p-8 text-center">
        <CheckCircle2 className="mx-auto size-12 text-[#ebd190]" aria-hidden />
        <h3 className="font-heading mt-4 text-2xl font-bold text-white">{t("sentTitle")}</h3>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">{t("sentText")}</p>
      </div>
    );

  return (
    <form
      onSubmit={form.handle(
        async (values) => {
          try {
            const response = await fetch("/api/contact", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                name: values.name,
                email: values.email,
                phone: values.phone,
                message: registrationMessage(values),
              }),
            });
            return { ok: response.ok, message: response.status === 429 ? t("tooMany") : null };
          } catch {
            return { ok: false, message: null };
          }
        },
        () => setSent(true)
      )}
      className="glass-panel space-y-5 rounded-2xl p-6 sm:p-8"
      noValidate
    >
      <Field autoComplete="name" className={input} label={t("name")} hint={t("nameHint")} {...form.field("name")} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field type="email" autoComplete="email" className={input} label={t("email")} {...form.field("email")} />
        <Field type="tel" autoComplete="tel" className={input} label={t("phone")} hint={t("phoneHint")} {...form.field("phone")} />
        <Field autoComplete="country-name" className={input} label={t("country")} {...form.field("country")} />
        <Field autoComplete="organization-title" className={input} label={t("jobTitle")} {...form.field("jobTitle")} />
      </div>
      <Field autoComplete="organization" className={input} label={t("employer")} {...form.field("employer")} />
      <TextareaField
        rows={3}
        className="border-[#b98251]/40 bg-white/5 text-white"
        label={t("notes")}
        hint={t("notesHint")}
        {...form.field("notes")}
      />
      <FormFooter form={form} submit={t("submit")} />
    </form>
  );
}
