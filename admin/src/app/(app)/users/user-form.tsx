"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Alert, Button, Field, Select } from "@/components/ui";
import { api } from "@/lib/api";

export type Catalog = { permissions: { code: string; name: string; sensitive: boolean; requiresTwoFactor: boolean }[]; roles: { name: string; displayName: string; permissions: string[] }[] };
export type User = { id?: string; email?: string; fullName?: string; fullNameAr?: string | null; role?: string | null; preferredLanguage?: string; isActive?: boolean };

// Add a panel account (it gets an invitation email to choose its password) or edit one. The backend refuses
// a duplicate email and changes to the CEO's own account; its message is shown as it comes.
export function UserForm({ user, roles }: { user?: User; roles: { name: string; displayName: string }[] }) {
  const t = useTranslations("users");
  const common = useTranslations("common");
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const editing = Boolean(user?.id);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const body = {
      fullName: text("fullName"),
      fullNameAr: text("fullNameAr") || null,
      role: text("role"),
      preferredLanguage: text("preferredLanguage"),
      ...(editing ? { isActive: form.get("isActive") === "true" } : { email: text("email") }),
    };
    setBusy(true);
    setError(null);
    const result = editing ? await api.put<{ id: string }>(`users/${user?.id}`, body) : await api.post<{ id: string }>("users", body);
    setBusy(false);
    if (!result.success) return setError(Object.values(result.errors ?? {}).flat()[0] ?? result.message ?? common("error"));
    router.push(`/users/${result.data?.id ?? user?.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        {editing ? null : <Field name="email" label={t("email")} type="email" required dir="ltr" hint={t("inviteHint")} />}
        <Field name="fullName" label={t("fullName")} defaultValue={user?.fullName} required maxLength={200} />
        <Field name="fullNameAr" label={t("fullNameAr")} defaultValue={user?.fullNameAr ?? ""} maxLength={200} dir="rtl" />
        <Select name="role" label={t("role")} defaultValue={user?.role ?? ""} required>
          <option value="" disabled>{t("pickRole")}</option>
          {roles.map((r) => <option key={r.name} value={r.name}>{r.displayName}</option>)}
        </Select>
        <Select name="preferredLanguage" label={t("language")} defaultValue={user?.preferredLanguage ?? "ar"}>
          <option value="ar">العربية</option>
          <option value="en">English</option>
        </Select>
        {editing ? (
          <Select name="isActive" label={t("stateCol")} defaultValue={user?.isActive === false ? "false" : "true"}>
            <option value="true">{t("active")}</option>
            <option value="false">{t("suspended")}</option>
          </Select>
        ) : null}
      </div>
      {error ? <Alert>{error}</Alert> : null}
      <div className="flex flex-wrap justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.back()}>{common("cancel")}</Button>
        <Button type="submit" disabled={busy}>{busy ? common("loading") : editing ? t("save") : t("create")}</Button>
      </div>
    </form>
  );
}
