"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { FormFooter, useForm, type Values } from "@/components/form";
import { Alert, Field, Select, Textarea } from "@/components/ui";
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
  const [error, setError] = useState<string | null>(null);
  const [secret, setSecret] = useState<{ idNumber: string; phone?: string | null } | null>(editing ? null : { idNumber: "" });
  const [docType, setDocType] = useState(person?.idDocumentType ?? "NationalId");
  const [roles, setRoles] = useState<string[]>(person?.roles?.map((r) => r.role) ?? ["Trainee"]);
  const trainer = person?.roles?.find((r) => r.role === "Trainer");
  const form = useForm<{ id: string }>({
    fields: ["fullName", "fullNameAr", "idDocumentType", "idNumber", "nationality", "gender", "birthDate", "phone", "email", "roles", "specialty", "specialtyAr", "bio", "bioAr"],
    success: common("saved"),
    autosave: editing,
  });

  useEffect(() => {
    if (!editing) return;
    void api.post<{ idNumber: string; phone?: string | null }>(`people/${person?.id}/reveal`).then((r) =>
      r.success && r.data ? setSecret(r.data) : setError(r.message ?? common("error")),
    );
  }, [editing, person?.id, common]);

  async function submit(values: Values) {
    const text = (name: string) => (values[name] ?? "").trim();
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
    return editing ? api.put<{ id: string }>(`people/${person?.id}`, body) : api.post<{ id: string }>("people", body);
  }

  if (!secret) return error ? <Alert>{error}</Alert> : <p className="muted">{common("loading")}</p>;

  return (
    <form onSubmit={form.handle(submit, (data) => {
      router.push(`/individuals/${data?.id ?? person?.id}`);
      router.refresh();
    })} className="flex flex-col gap-5">
      <section className="ai-card form-sec">
        <div className="form-sec-h"><span className="step-n ai-mono">1</span><h2>{t("identity")}</h2></div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t("fullNameAr")} defaultValue={person?.fullNameAr ?? ""} maxLength={200} dir="rtl" {...form.field("fullNameAr")} />
          <Field label={t("fullName")} defaultValue={person?.fullName} required maxLength={200} dir="ltr" {...form.field("fullName")} />
          <Select name="idDocumentType" label={t("idType")} value={docType} onChange={(e) => setDocType(e.target.value)}>
            <option value="NationalId">{t("idTypes.NationalId")}</option>
            <option value="Passport">{t("idTypes.Passport")}</option>
          </Select>
          <Field label={t("idNumber")} defaultValue={secret.idNumber} required dir="ltr" inputMode={docType === "NationalId" ? "numeric" : undefined} maxLength={docType === "NationalId" ? 14 : 20} hint={docType === "NationalId" ? t("nidHint") : undefined} {...form.field("idNumber")} />
          <Field label={t("nationality")} defaultValue={person?.nationality ?? "EG"} required maxLength={2} dir="ltr" hint={t("nationalityHint")} {...form.field("nationality")} />
          {docType === "Passport" ? (
            <>
              <Select label={t("gender")} defaultValue={person?.gender ?? ""} {...form.field("gender")}>
                <option value="">—</option>
                <option value="Male">{t("genders.Male")}</option>
                <option value="Female">{t("genders.Female")}</option>
              </Select>
              <Field label={t("birthDate")} type="date" defaultValue={person?.birthDate ?? ""} dir="ltr" {...form.field("birthDate")} />
            </>
          ) : null}
        </div>
      </section>
      <section className="ai-card form-sec">
        <div className="form-sec-h"><span className="step-n ai-mono">2</span><h2>{t("contact")}</h2></div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t("phone")} type="tel" defaultValue={secret.phone ?? ""} dir="ltr" {...form.field("phone")} />
          <Field label={t("email")} type="email" defaultValue={person?.email ?? ""} dir="ltr" {...form.field("email")} />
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
            <Field label={t("specialtyAr")} defaultValue={trainer?.specialtyAr ?? ""} dir="rtl" maxLength={200} {...form.field("specialtyAr")} />
            <Field label={t("specialty")} defaultValue={trainer?.specialty ?? ""} dir="ltr" maxLength={200} {...form.field("specialty")} />
            <Textarea label={t("bioAr")} defaultValue={trainer?.bioAr ?? ""} dir="rtl" rows={3} maxLength={2000} {...form.field("bioAr")} />
            <Textarea label={t("bio")} defaultValue={trainer?.bio ?? ""} dir="ltr" rows={3} maxLength={2000} {...form.field("bio")} />
          </div>
        ) : null}
      </section>
      <FormFooter form={form} submit={editing ? t("save") : t("create")} className="flex flex-wrap justify-end gap-3"
        cancel={{ label: common("cancel"), onClick: () => router.back() }} />
    </form>
  );
}
