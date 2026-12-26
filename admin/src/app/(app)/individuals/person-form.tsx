"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { FormFooter, useForm, type Values } from "@/components/form";
import { Field, Select } from "@/components/ui";
import { api } from "@/lib/api";
import { idDocumentTypes, personRoles } from "@/lib/person-rules";
import * as rules from "@/lib/rules";

// Register a person: a trainee, a trainer or a member of staff. The certificate screen can only pick a person who
// already exists, so this is where one comes from when they did not arrive through the public trainee enrolment.
// The national ID is typed once and never shown again; the register lists it masked.
// `initial` is an accepted registration, so what the applicant already wrote is not typed again.
export function PersonForm({ initial }: { initial?: { name: string; email: string; phone: string } }) {
  const t = useTranslations("individuals");
  const common = useTranslations("common");
  const router = useRouter();
  const [role, setRole] = useState<string>(initial ? "Trainee" : "Staff");
  const [documentType, setDocumentType] = useState<string>("NationalId");

  const arabic = rules.arabicName.test(initial?.name ?? "");
  const trainee = role === "Trainee";
  const national = documentType === "NationalId";

  // PersonFieldsValidator, field by field: a trainee needs both names, a mobile and an email; the national ID has to
  // be a real one (14 digits, a real birth date, a governorate in the list) and its holder's nationality is EG.
  function check(values: Values): Record<string, rules.RuleError> {
    const name = values.fullName ?? "";
    const nameAr = values.fullNameAr ?? "";
    const id = values.idNumber ?? "";
    const phone = values.phone ?? "";
    const email = values.email ?? "";
    const nationality = values.nationality ?? "";
    return {
      fullName: rules.first(
        rules.required(name),
        rules.maxLength(name, 200),
        rules.latinName.test(name) ? null : { key: "latinName" },
      ),
      fullNameAr: rules.first(
        trainee && !nameAr ? { key: "required" } : null,
        rules.maxLength(nameAr, 200),
        nameAr && !rules.arabicName.test(nameAr) ? { key: "arabicName" } : null,
      ),
      // Required of a trainee only; when a number is given it still has to be a real one.
      idNumber: rules.first(
        trainee && !id ? { key: "required" } : null,
        rules.maxLength(id, 40),
        id ? (national ? rules.nationalId(id) : rules.passport(id)) : null,
      ),
      nationality: rules.first(
        /^[A-Za-z]{2}$/.test(nationality) ? null : { key: "invalidNationality" },
        national && nationality.toUpperCase() !== "EG" ? { key: "nationalIdRequiresEgypt" } : null,
      ),
      phone: trainee ? rules.first(rules.required(phone), phone ? rules.phone(phone) : null) : phone ? rules.phone(phone) : null,
      email: trainee ? rules.first(rules.required(email), rules.email(email)) : rules.email(email),
    };
  }

  const form = useForm<{ id: string }>({
    fields: ["fullName", "fullNameAr", "idNumber", "nationality", "phone", "email"],
    check,
    success: t("created"),
  });

  return (
    <form
      className="flex flex-col gap-5"
      noValidate
      onSubmit={form.handle(async (values) => {
        const result = await api.post<{ id: string }>("people", {
          fullName: (values.fullName ?? "").trim(),
          fullNameAr: (values.fullNameAr ?? "").trim() || null,
          idDocumentType: documentType,
          idNumber: (values.idNumber ?? "").trim(),
          nationality: (values.nationality ?? "").toUpperCase(),
          phone: (values.phone ?? "").trim() || null,
          email: (values.email ?? "").trim() || null,
          roles: [{ role }],
        });
        // Back to the register, filtered to the person just added, so it is visibly there.
        if (result.success) router.push(`/individuals?q=${encodeURIComponent((values.fullName ?? "").trim())}`);
        return result;
      })}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t("fullName")} hint={t("fullNameHint")} required maxLength={200} dir="ltr" autoComplete="off" defaultValue={initial && !arabic ? initial.name : ""} {...form.field("fullName")} />
        <Field label={t("fullNameAr")} hint={t("fullNameArHint")} maxLength={200} dir="rtl" autoComplete="off" defaultValue={initial && arabic ? initial.name : ""} {...form.field("fullNameAr")} />
        <Select name="idDocumentType" label={t("idDocumentType")} hint={t("idDocumentTypeHint")} value={documentType}
          onChange={(event) => { setDocumentType(event.target.value); form.reset(); }}>
          {idDocumentTypes.map((type) => (
            <option key={type} value={type}>{t(type === "NationalId" ? "nationalId" : "passport")}</option>
          ))}
        </Select>
        <Field
          label={national ? t("nationalId") : t("passport")}
          hint={national ? t("idNumberHint") : t("passportHint")}
          required
          maxLength={40}
          dir="ltr"
          inputMode={national ? "numeric" : "text"}
          autoComplete="off"
          {...form.field("idNumber")}
        />
        <Field label={t("nationality")} hint={t("nationalityHint")} required maxLength={2} defaultValue="EG" dir="ltr" autoComplete="off" {...form.field("nationality")} />
        <Select name="role" label={t("role")} hint={t("roleHint")} value={role}
          onChange={(event) => { setRole(event.target.value); form.reset(); }}>
          {personRoles.map((name) => (
            <option key={name} value={name}>{t(`role${name}`)}</option>
          ))}
        </Select>
        <Field label={t("phone")} hint={t("phoneHint")} maxLength={20} dir="ltr" autoComplete="off" defaultValue={initial?.phone} {...form.field("phone")} />
        <Field label={t("email")} type="email" hint={t("emailHint")} maxLength={256} dir="ltr" autoComplete="off" defaultValue={initial?.email} {...form.field("email")} />
      </div>
      <FormFooter form={form} submit={t("create")} cancel={{ label: common("cancel"), onClick: () => router.back() }} className="flex flex-wrap justify-end gap-3" />
    </form>
  );
}
