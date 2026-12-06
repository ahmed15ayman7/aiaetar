"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Alert, Button, Field, Select } from "@/components/ui";
import { api } from "@/lib/api";

export type RoleOption = { name: string; displayName: string };

// Inviting a staff member: the account is created without a password and the person gets an email with a link to
// choose one (48 hours, single use). The API refuses a role that needs a permission the caller cannot grant.
export function InviteUser({ roles }: { roles: RoleOption[] }) {
  const t = useTranslations("users");
  const common = useTranslations("common");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();

    setBusy(true);
    setFailure(null);
    setSentTo(null);

    const result = await api.post<{ id: string }>("users", {
      fullName: text("fullName"),
      fullNameAr: text("fullNameAr") || null,
      email: text("email"),
      role: text("role"),
      preferredLanguage: text("preferredLanguage"),
    });
    setBusy(false);

    if (result.success) {
      setSentTo(text("email"));
      setOpen(false);
      router.refresh();
      return;
    }

    const fieldErrors = Object.values(result.errors ?? {}).flat();
    setFailure(fieldErrors.length > 0 ? fieldErrors.join(" ") : (result.message ?? common("error")));
  }

  return (
    <div className="flex flex-col items-stretch gap-3">
      <Button type="button" variant={open ? "outline" : "primary"} onClick={() => { setOpen(!open); setSentTo(null); }}>
        {open ? t("cancel") : t("invite")}
      </Button>
      {sentTo ? <Alert tone="success">{t("inviteSent", { email: sentTo })}</Alert> : null}
      {open ? (
        <form onSubmit={submit} noValidate className="flex w-[22rem] flex-col gap-3 rounded-lg bg-surface p-4 text-start shadow-card">
          <span className="text-[15px] font-semibold text-ink">{t("inviteTitle")}</span>
          <span className="text-[13px] text-ink-muted">{t("inviteHint")}</span>
          {failure ? <Alert>{failure}</Alert> : null}
          <Field name="fullName" label={t("fullName")} required autoComplete="off" />
          <Field name="fullNameAr" label={t("fullNameAr")} autoComplete="off" dir="rtl" />
          <Field name="email" label={t("email")} type="email" required dir="ltr" autoComplete="off" />
          <Select name="role" label={t("role")} defaultValue="editor">
            {roles.map((role) => (
              <option key={role.name} value={role.name}>{role.displayName}</option>
            ))}
          </Select>
          <Select name="preferredLanguage" label={t("language")} defaultValue="ar">
            <option value="ar">{t("arabic")}</option>
            <option value="en">{t("english")}</option>
          </Select>
          <Button type="submit" disabled={busy}>{busy ? t("sending") : t("sendInvite")}</Button>
        </form>
      ) : null}
    </div>
  );
}
