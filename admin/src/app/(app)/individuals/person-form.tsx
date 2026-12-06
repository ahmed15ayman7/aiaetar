"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Alert, Button, Field, Select } from "@/components/ui";
import { api } from "@/lib/api";
import { idDocumentTypes, personRoles, validatePerson, type PersonDraft } from "@/lib/person-rules";

// Register a person: a trainee, a trainer or a member of staff. The certificate screen can only pick a person who
// already exists, so this is where one comes from when they did not arrive through the public trainee enrolment.
// The national ID is typed once and never shown again; the register lists it masked.
export function PersonForm() {
  const t = useTranslations("individuals");
  const common = useTranslations("common");
  const router = useRouter();
  const [role, setRole] = useState<string>("Staff");
  const [documentType, setDocumentType] = useState<string>("NationalId");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const draft: PersonDraft = {
      fullName: text("fullName"),
      fullNameAr: text("fullNameAr"),
      idDocumentType: documentType,
      idNumber: text("idNumber"),
      nationality: text("nationality"),
      phone: text("phone"),
      email: text("email"),
      role,
    };
    const invalid = validatePerson(draft);
    if (invalid) return setError(t(invalid));

    setBusy(true);
    setError(null);
    const result = await api.post<{ id: string }>("people", {
      fullName: draft.fullName,
      fullNameAr: draft.fullNameAr || null,
      idDocumentType: draft.idDocumentType,
      idNumber: draft.idNumber,
      nationality: draft.nationality.toUpperCase(),
      phone: draft.phone || null,
      email: draft.email || null,
      roles: [{ role: draft.role }],
    });
    setBusy(false);
    if (!result.success) {
      // The API's own message first (a duplicate ID names the existing person), then the first field error.
      return setError(result.message ?? Object.values(result.errors ?? {}).flat()[0] ?? common("error"));
    }
    // Back to the register, filtered to the person just added, so it is visibly there.
    router.push(`/individuals?q=${encodeURIComponent(draft.fullName)}`);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="fullName" label={t("fullName")} hint={t("fullNameHint")} required maxLength={200} dir="ltr" autoComplete="off" />
        <Field name="fullNameAr" label={t("fullNameAr")} hint={t("fullNameArHint")} maxLength={200} dir="rtl" autoComplete="off" />
        <Select name="idDocumentType" label={t("idDocumentType")} value={documentType} onChange={(e) => setDocumentType(e.target.value)}>
          {idDocumentTypes.map((type) => (
            <option key={type} value={type}>{t(type === "NationalId" ? "nationalId" : "passport")}</option>
          ))}
        </Select>
        <Field
          name="idNumber"
          label={documentType === "NationalId" ? t("nationalId") : t("passport")}
          hint={documentType === "NationalId" ? t("idNumberHint") : t("passportHint")}
          required
          maxLength={40}
          dir="ltr"
          inputMode={documentType === "NationalId" ? "numeric" : "text"}
          autoComplete="off"
        />
        <Field name="nationality" label={t("nationality")} hint={t("nationalityHint")} required maxLength={2} defaultValue="EG" dir="ltr" autoComplete="off" />
        <Select name="role" label={t("role")} value={role} onChange={(e) => setRole(e.target.value)}>
          {personRoles.map((name) => (
            <option key={name} value={name}>{t(`role${name}`)}</option>
          ))}
        </Select>
        <Field name="phone" label={t("phone")} hint={t("phoneHint")} maxLength={20} dir="ltr" autoComplete="off" />
        <Field name="email" label={t("email")} type="email" maxLength={256} dir="ltr" autoComplete="off" />
      </div>
      {error ? <Alert>{error}</Alert> : null}
      <div className="flex flex-wrap justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.back()}>{common("cancel")}</Button>
        <Button type="submit" disabled={busy}>{busy ? common("loading") : t("create")}</Button>
      </div>
    </form>
  );
}
