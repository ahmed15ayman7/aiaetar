"use client";

import { CheckCircle2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { FormFooter, useForm, type Values } from "@/components/form";
import { Pickers } from "@/components/ui/pickers";
import { DateField, Field, SelectField, TextareaField } from "@/components/ui/field";
import { answerError, type RegistrationQuestion } from "@/lib/registration-rules";
import * as rules from "@/lib/rules";

const input = "h-11 border-[#b98251]/40 bg-white/5 text-white";

const inputTypes = { Text: "text", Number: "number" } as const;

// Name, email and phone are asked on every page; the rest are the questions staff wrote for this program.
export function RegistrationForm({ slug, questions }: { slug: string; questions: RegistrationQuestion[] }) {
  const t = useTranslations("registration.form");
  const locale = useLocale();
  const [sent, setSent] = useState(false);
  const form = useForm<null>({
    fields: ["name", "email", "phone", ...questions.map((q) => `answers.${q.id}`)],
    check: (values: Values) => ({
      name: rules.first(rules.required(values.name), rules.maxLength(values.name, 120)),
      email: rules.first(rules.required(values.email), rules.email(values.email), rules.maxLength(values.email, 200)),
      phone: rules.first(rules.required(values.phone), rules.maxLength(values.phone, 40)),
      ...Object.fromEntries(questions.map((q) => [`answers.${q.id}`, answerError(q, values[`answers.${q.id}`])])),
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
            const response = await fetch(`/api/register/${encodeURIComponent(slug)}`, {
              method: "POST",
              headers: { "Content-Type": "application/json", "Accept-Language": locale },
              body: JSON.stringify({
                name: values.name,
                email: values.email,
                phone: values.phone,
                answers: Object.fromEntries(questions.map((q) => [q.id, values[`answers.${q.id}`] ?? ""])),
                website: values.website,
              }),
            });
            if (response.ok) return { ok: true };
            const body = await response.json().catch(() => null);
            // Each refusal goes under its own question.
            form.setErrors(Object.fromEntries(Object.entries<string[]>(body?.errors ?? {}).map(([field, found]) => [field, found[0]])));
            return { ok: false, message: response.status === 429 ? t("tooMany") : response.status < 500 ? body?.error : null };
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
      </div>
      {questions.map((q) => {
        const props = { ...form.field(`answers.${q.id}`), label: q.required ? q.label : t("optional", { label: q.label }), dir: "auto" };
        if (q.type === "LongText")
          return <TextareaField key={q.id} rows={3} className="border-[#b98251]/40 bg-white/5 text-white" {...props} />;
        if (q.type === "Choice")
          return (
            <SelectField key={q.id} defaultValue="" className="border-[#b98251]/40 bg-[#0f2852] text-white" {...props}>
              <option value="">{t("choose")}</option>
              {q.options.map((option) => <option key={option}>{option}</option>)}
            </SelectField>
          );
        if (q.type === "Date") return <DateField key={q.id} className={input} {...props} />;
        return <Field key={q.id} type={inputTypes[q.type]} step={q.type === "Number" ? "any" : undefined} className={input} {...props} />;
      })}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      <FormFooter form={form} submit={t("submit")} />
      <Pickers />
    </form>
  );
}
