"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

import { FormFooter, useForm, type Values } from "@/components/form";
import { Field, Select } from "@/components/ui";
import { api } from "@/lib/api";

export type Catalog = { permissions: { code: string; name: string; sensitive: boolean; requiresTwoFactor: boolean }[]; roles: { name: string; displayName: string; permissions: string[] }[] };
export type User = { id?: string; email?: string; fullName?: string; fullNameAr?: string | null; role?: string | null; preferredLanguage?: string; isActive?: boolean };

// Add a panel account (it gets an invitation email to choose its password) or edit one. The backend refuses
// a duplicate email and changes to the CEO's own account; its message is shown as it comes.
export function UserForm({ user, roles }: { user?: User; roles: { name: string; displayName: string }[] }) {
  const t = useTranslations("users");
  const common = useTranslations("common");
  const router = useRouter();
  const editing = Boolean(user?.id);
  // Draft kept, no auto save: a role or a suspension takes effect the moment it saves, so it waits for the button.
  const form = useForm<{ id: string }>({
    fields: ["email", "fullName", "fullNameAr", "role", "preferredLanguage", "isActive"],
    success: editing ? common("saved") : t("added"),
  });

  async function submit(values: Values) {
    const text = (name: string) => (values[name] ?? "").trim();
    const body = {
      fullName: text("fullName"),
      fullNameAr: text("fullNameAr") || null,
      role: text("role"),
      preferredLanguage: text("preferredLanguage"),
      ...(editing ? { isActive: values.isActive === "true" } : { email: text("email") }),
    };
    return editing ? api.put<{ id: string }>(`users/${user?.id}`, body) : api.post<{ id: string }>("users", body);
  }

  return (
    <form onSubmit={form.handle(submit, (data) => {
      router.push(`/users/${data?.id ?? user?.id}`);
      router.refresh();
    })} className="flex flex-col gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        {editing ? null : <Field label={t("email")} type="email" required dir="ltr" hint={t("inviteHint")} {...form.field("email")} />}
        <Field label={t("fullName")} defaultValue={user?.fullName} required maxLength={200} {...form.field("fullName")} />
        <Field label={t("fullNameAr")} defaultValue={user?.fullNameAr ?? ""} maxLength={200} dir="rtl" {...form.field("fullNameAr")} />
        <Select label={t("role")} defaultValue={user?.role ?? ""} required {...form.field("role")}>
          <option value="" disabled>{t("pickRole")}</option>
          {roles.map((r) => <option key={r.name} value={r.name}>{r.displayName}</option>)}
        </Select>
        <Select label={t("language")} defaultValue={user?.preferredLanguage ?? "ar"} {...form.field("preferredLanguage")}>
          <option value="ar">العربية</option>
          <option value="en">English</option>
        </Select>
        {editing ? (
          <Select label={t("stateCol")} defaultValue={user?.isActive === false ? "false" : "true"} {...form.field("isActive")}>
            <option value="true">{t("active")}</option>
            <option value="false">{t("suspended")}</option>
          </Select>
        ) : null}
      </div>
      <FormFooter form={form} submit={editing ? t("save") : t("create")} className="flex flex-wrap justify-end gap-3"
        cancel={{ label: common("cancel"), onClick: () => router.back() }} />
    </form>
  );
}
