"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { FormFooter, useForm, type Values } from "@/components/form";
import { Button, Field, Select } from "@/components/ui";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";

export type RoleOption = { name: string; displayName: string };

// Inviting a staff member: the account is created without a password and the person gets an email with a link to
// choose one (48 hours, single use). The API refuses a role that needs a permission the caller cannot grant.
export function InviteUser({ roles }: { roles: RoleOption[] }) {
  const t = useTranslations("users");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  // CreateUserDtoValidator: the name and the email are required and capped at 200 and 256. The API does not check the
  // address' shape here, so neither does the form: refusing a typo the API would accept is a mismatch, not a guard.
  function check(values: Values): Record<string, rules.RuleError> {
    return {
      fullName: rules.first(rules.required(values.fullName), rules.maxLength(values.fullName, 200)),
      fullNameAr: rules.maxLength(values.fullNameAr, 200),
      email: rules.first(rules.required(values.email), rules.maxLength(values.email, 256)),
    };
  }

  const form = useForm<{ id: string }>({
    fields: ["fullName", "fullNameAr", "email", "role", "preferredLanguage"],
    check,
    success: t("inviteSent", { email: "" }).trim(),
  });

  return (
    <div className="flex flex-col items-stretch gap-3">
      <Button type="button" variant={open ? "outline" : "primary"} onClick={() => { setOpen(!open); setSentTo(null); form.reset(); }}>
        {open ? t("cancel") : t("invite")}
      </Button>
      {sentTo ? <p role="status" className="text-[13px] text-ink-muted">{t("inviteSent", { email: sentTo })}</p> : null}
      {open ? (
        <form
          noValidate
          className="flex w-[22rem] flex-col gap-3 rounded-lg bg-surface p-4 text-start shadow-card"
          onSubmit={form.handle(async (values) => {
            const text = (name: string) => (values[name] ?? "").trim();
            const result = await api.post<{ id: string }>("users", {
              fullName: text("fullName"),
              fullNameAr: text("fullNameAr") || null,
              email: text("email"),
              role: text("role"),
              preferredLanguage: text("preferredLanguage"),
            });
            if (result.success) {
              setSentTo(text("email"));
              setOpen(false);
              router.refresh();
            }
            return result;
          })}
        >
          <span className="text-[15px] font-semibold text-ink">{t("inviteTitle")}</span>
          <span className="text-[13px] text-ink-muted">{t("inviteHint")}</span>
          <Field label={t("fullName")} hint={t("fullNameHint")} required autoComplete="off" {...form.field("fullName")} />
          <Field label={t("fullNameAr")} hint={t("fullNameArHint")} autoComplete="off" dir="rtl" {...form.field("fullNameAr")} />
          <Field label={t("email")} type="email" hint={t("emailHint")} required dir="ltr" autoComplete="off" {...form.field("email")} />
          <Select name="role" label={t("role")} hint={t("roleHint")} defaultValue="editor">
            {roles.map((role) => (
              <option key={role.name} value={role.name}>{role.displayName}</option>
            ))}
          </Select>
          <Select name="preferredLanguage" label={t("language")} hint={t("languageHint")} defaultValue="ar">
            <option value="ar">{t("arabic")}</option>
            <option value="en">{t("english")}</option>
          </Select>
          <FormFooter form={form} submit={t("sendInvite")} className="flex justify-end gap-3" />
        </form>
      ) : null}
    </div>
  );
}
