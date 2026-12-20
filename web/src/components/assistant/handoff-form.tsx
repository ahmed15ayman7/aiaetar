"use client";

import { useTranslations } from "next-intl";

import { FormFooter, useForm, type Result, type Values } from "@/components/form";
import { Field, TextareaField } from "@/components/ui/field";
import * as rules from "@/lib/rules";

import { handoffMessage, type HandoffTurn } from "./handoff";

const INPUT = "border-[#b98251]/40 bg-white/5 text-white";

// "Talk to a person": the contact form's own fields and rules, sent through the same route, so it lands in the staff
// inbox (and the bell) as a contact message with the conversation inside it. Nothing new is stored anywhere.
export function HandoffForm({ turns, onSent, onCancel }: { turns: HandoffTurn[]; onSent: () => void; onCancel: () => void }) {
  const t = useTranslations("assistant.handoff");
  const contact = useTranslations("contact");
  const labels = {
    transcript: t("transcript"),
    visitor: t("visitor"),
    assistant: t("assistant"),
  };
  const form = useForm<null>({
    fields: ["name", "email", "phone", "note"],
    check: (values: Values) => ({
      name: rules.first(rules.required(values.name), rules.maxLength(values.name, 120)),
      email: rules.first(rules.required(values.email), rules.email(values.email), rules.maxLength(values.email, 200)),
      phone: rules.first(rules.required(values.phone), rules.maxLength(values.phone, 40)),
      // With no conversation to carry, the note is the whole message.
      note: turns.length === 0 && values.note !== undefined ? rules.required(values.note) : null,
    }),
    success: null,
  });

  return (
    <form
      onSubmit={form.handle(async (values) => {
        try {
          const response = await fetch("/api/contact", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: values.name,
              email: values.email,
              phone: values.phone,
              message: handoffMessage(values.note ?? "", turns, labels),
              website: values.website,
            }),
          });
          const body = (await response.json().catch(() => null)) as {
            error?: string;
          } | null;
          return response.ok ? ({ ok: true } as Result<null>) : { ok: false, message: body?.error ?? null };
        } catch {
          return { ok: false, message: null };
        }
      }, onSent)}
      className="flex flex-1 flex-col gap-3 overflow-y-auto p-4"
      noValidate
    >
      <p className="font-semibold">{t("title")}</p>
      <p className="text-sm text-slate-300">{t("intro")}</p>
      <Field autoComplete="name" className={INPUT} label={contact("name")} {...form.field("name")} />
      <Field type="email" autoComplete="email" dir="ltr" className={INPUT} label={contact("email")} {...form.field("email")} />
      <Field type="tel" autoComplete="tel" dir="ltr" className={INPUT} label={contact("phone")} {...form.field("phone")} />
      <TextareaField rows={2} maxLength={1000} className={INPUT} label={t("note")} {...form.field("note")} />
      {/* The hidden field a real visitor never fills; the system answers a filled one as success and stores nothing. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      <FormFooter form={form} submit={t("submit")} className="flex flex-wrap items-center justify-end gap-3">
        <button type="button" onClick={onCancel} className="min-h-11 px-3 text-sm text-slate-300 hover:text-white">
          {t("cancel")}
        </button>
      </FormFooter>
    </form>
  );
}
