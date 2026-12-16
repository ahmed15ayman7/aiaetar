"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { Alert, Button, Field, Select, Textarea } from "@/components/ui";
import { api } from "@/lib/api";

type Role = { role: string; specialty?: string | null; specialtyAr?: string | null; bio?: string | null; bioAr?: string | null };
export type Person = {
  id?: string; fullName?: string; fullNameAr?: string | null; idDocumentType?: string; nationality?: string; gender?: string | null;
  birthDate?: string | null; email?: string | null; roles?: Role[];
};

const ROLES = ["Trainee", "Trainer", "Staff"];

// Register a person (prototype FormPage for individuals) or edit one. Editing sends the full ID number and phone,
// so the form first reveals them: an audited request, the same one the profile's "show" button makes.
export function PersonForm({ person }: { person?: Person }) {
  const t = useTranslations("people");
  const common = useTranslations("common");
  const router = useRouter();
  const editing = Boolean(person?.id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [secret, setSecret] = useState<{ idNumber: string; phone?: string | null } | null>(editing ? null : { idNumber: "" });
  const [docType, setDocType] = useState(person?.idDocumentType ?? "NationalId");
  const [roles, setRoles] = useState<string[]>(person?.roles?.map((r) => r.role) ?? ["Trainee"]);
  const trainer = person?.roles?.find((r) => r.role === "Trainer");

  useEffect(() => {
    if (!editing) return;
    void api.post<{ idNumber: string; phone?: string | null }>(`people/${person?.id}/reveal`).then((r) =>
      r.success && r.data ? setSecret(r.data) : setError(r.message ?? common("error")),
    );
  }, [editing, person?.id, common]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const body = {
      fullName: text("fullName"),
      fullNameAr: text("fullNameAr") || null,
      idDocumentType: docType,
      idNumber: text("idNumber"),
      nationality: text("nationality").toUpperCase(),
      gender: text("gender") || null,
      birthDate: text("birthDate") || null,
      phone: text("phone") || null,
      email: text("email") || null,
      roles: roles.map((role) =>
        role === "Trainer"
          ? { role, specialty: text("specialty") || null, specialtyAr: text("specialtyAr") || null, bio: text("bio") || null, bioAr: text("bioAr") || null }
          : { role },
      ),
    };
    setBusy(true);
    setError(null);
    const result = editing ? await api.put<{ id: string }>(`people/${person?.id}`, body) : await api.post<{ id: string }>("people", body);
    setBusy(false);
    if (!result.success) return setError(Object.values(result.errors ?? {}).flat()[0] ?? result.message ?? common("error"));
    router.push(`/individuals/${result.data?.id ?? person?.id}`);
    router.refresh();
  }

  if (!secret) return error ? <Alert>{error}</Alert> : <p className="muted">{common("loading")}</p>;

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <section className="ai-card form-sec">
        <div className="form-sec-h"><span className="step-n ai-mono">1</span><h2>{t("identity")}</h2></div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field name="fullNameAr" label={t("fullNameAr")} defaultValue={person?.fullNameAr ?? ""} maxLength={200} dir="rtl" />
          <Field name="fullName" label={t("fullName")} defaultValue={person?.fullName} required maxLength={200} dir="ltr" />
          <Select name="idDocumentType" label={t("idType")} value={docType} onChange={(e) => setDocType(e.target.value)}>
            <option value="NationalId">{t("idTypes.NationalId")}</option>
            <option value="Passport">{t("idTypes.Passport")}</option>
          </Select>
          <Field name="idNumber" label={t("idNumber")} defaultValue={secret.idNumber} required dir="ltr" inputMode={docType === "NationalId" ? "numeric" : undefined} maxLength={docType === "NationalId" ? 14 : 20} hint={docType === "NationalId" ? t("nidHint") : undefined} />
          <Field name="nationality" label={t("nationality")} defaultValue={person?.nationality ?? "EG"} required maxLength={2} dir="ltr" hint={t("nationalityHint")} />
          {docType === "Passport" ? (
            <>
              <Select name="gender" label={t("gender")} defaultValue={person?.gender ?? ""}>
                <option value="">—</option>
                <option value="Male">{t("genders.Male")}</option>
                <option value="Female">{t("genders.Female")}</option>
              </Select>
              <Field name="birthDate" label={t("birthDate")} type="date" defaultValue={person?.birthDate ?? ""} dir="ltr" />
            </>
          ) : null}
        </div>
      </section>
      <section className="ai-card form-sec">
        <div className="form-sec-h"><span className="step-n ai-mono">2</span><h2>{t("contact")}</h2></div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field name="phone" label={t("phone")} type="tel" defaultValue={secret.phone ?? ""} dir="ltr" />
          <Field name="email" label={t("email")} type="email" defaultValue={person?.email ?? ""} dir="ltr" />
        </div>
      </section>
      <section className="ai-card form-sec">
        <div className="form-sec-h"><span className="step-n ai-mono">3</span><h2>{t("rolesTitle")}</h2></div>
        <div className="ai-row">
          {ROLES.map((r) => (
            <button key={r} type="button" className="chip" aria-pressed={roles.includes(r)} onClick={() => setRoles(roles.includes(r) ? roles.filter((x) => x !== r) : [...roles, r])}>
              {t(`roles.${r}`)}
            </button>
          ))}
        </div>
        {roles.includes("Trainer") ? (
          <div className="grid gap-5 sm:grid-cols-2" style={{ marginTop: 16 }}>
            <Field name="specialtyAr" label={t("specialtyAr")} defaultValue={trainer?.specialtyAr ?? ""} dir="rtl" maxLength={200} />
            <Field name="specialty" label={t("specialty")} defaultValue={trainer?.specialty ?? ""} dir="ltr" maxLength={200} />
            <Textarea name="bioAr" label={t("bioAr")} defaultValue={trainer?.bioAr ?? ""} dir="rtl" rows={3} maxLength={2000} />
            <Textarea name="bio" label={t("bio")} defaultValue={trainer?.bio ?? ""} dir="ltr" rows={3} maxLength={2000} />
          </div>
        ) : null}
      </section>
      {error ? <Alert>{error}</Alert> : null}
      <div className="flex flex-wrap justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.back()}>{common("cancel")}</Button>
        <Button type="submit" disabled={busy || roles.length === 0}>{busy ? common("loading") : editing ? t("save") : t("create")}</Button>
      </div>
    </form>
  );
}
