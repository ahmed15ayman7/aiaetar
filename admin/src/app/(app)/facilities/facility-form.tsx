"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

import { FormFooter, useForm, type Values } from "@/components/form";
import { Field, Select } from "@/components/ui";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";

export type Facility = {
  id?: string;
  name?: string;
  nameAr?: string | null;
  commercialRegister?: string | null;
  activity?: string | null;
  activityAr?: string | null;
  sites?: string | null;
  sitesAr?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  addressAr?: string | null;
  isActive?: boolean;
};

// Register a facility or edit one. English is the required name; the Arabic one is what the Arabic UI and the
// certificate snapshots show. The backend re-checks the duplicate commercial register, so its errorCode decides.
export function FacilityForm({ facility }: { facility?: Facility }) {
  const t = useTranslations("facility");
  const common = useTranslations("common");
  const router = useRouter();
  const editing = Boolean(facility?.id);

  // CreateFacilityDtoValidator: the English name is required, everything else is optional and capped at the length
  // the column holds, and the email has to be an address the API would accept.
  function check(values: Values): Record<string, rules.RuleError> {
    return {
      name: rules.first(rules.required(values.name), rules.maxLength(values.name, 200)),
      nameAr: rules.maxLength(values.nameAr, 200),
      commercialRegister: rules.maxLength(values.commercialRegister, 50),
      email: rules.email(values.email ?? ""),
      phone: rules.maxLength(values.phone, 32),
      activity: rules.maxLength(values.activity, 200),
      activityAr: rules.maxLength(values.activityAr, 200),
      address: rules.maxLength(values.address, 300),
      addressAr: rules.maxLength(values.addressAr, 300),
      sites: rules.maxLength(values.sites, 500),
      sitesAr: rules.maxLength(values.sitesAr, 500),
    };
  }

  const form = useForm<{ id: string }>({
    fields: ["name", "nameAr", "commercialRegister", "email", "phone", "activity", "activityAr", "address", "addressAr", "sites", "sitesAr"],
    check,
    success: editing ? t("saved") : t("created"),
  });

  return (
    <form
      className="flex flex-col gap-5"
      noValidate
      onSubmit={form.handle(async (values, data) => {
        const text = (name: string) => (values[name] ?? "").trim();
        const result = editing
          ? await api.put<{ id: string }>(`facilities/${facility?.id}`, {
            name: text("name"),
            nameAr: text("nameAr") || null,
            commercialRegister: text("commercialRegister") || null,
            activity: text("activity") || null,
            activityAr: text("activityAr") || null,
            sites: text("sites") || null,
            sitesAr: text("sitesAr") || null,
            email: text("email") || null,
            phone: text("phone") || null,
            address: text("address") || null,
            addressAr: text("addressAr") || null,
            isActive: data.get("isActive") === "true",
          })
          : await api.post<{ id: string }>("facilities", {
            name: text("name"),
            nameAr: text("nameAr") || null,
            commercialRegister: text("commercialRegister") || null,
            activity: text("activity") || null,
            activityAr: text("activityAr") || null,
            sites: text("sites") || null,
            sitesAr: text("sitesAr") || null,
            email: text("email") || null,
            phone: text("phone") || null,
            address: text("address") || null,
            addressAr: text("addressAr") || null,
          });
        if (result.success) router.push(`/facilities/${result.data?.id ?? facility?.id}`);
        return result;
      })}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t("name")} hint={t("nameHint")} defaultValue={facility?.name} required maxLength={200} {...form.field("name")} />
        <Field label={t("nameAr")} hint={t("nameArHint")} defaultValue={facility?.nameAr ?? ""} maxLength={200} dir="rtl" {...form.field("nameAr")} />
        <Field label={t("commercialRegister")} hint={t("commercialRegisterHint")} defaultValue={facility?.commercialRegister ?? ""} maxLength={50} dir="ltr" {...form.field("commercialRegister")} />
        <Field label={t("email")} type="email" hint={t("emailHint")} defaultValue={facility?.email ?? ""} dir="ltr" {...form.field("email")} />
        <Field label={t("phone")} hint={t("phoneHint")} defaultValue={facility?.phone ?? ""} dir="ltr" {...form.field("phone")} />
        <Field label={t("activity")} hint={t("activityHint")} defaultValue={facility?.activity ?? ""} maxLength={200} {...form.field("activity")} />
        <Field label={t("activityAr")} hint={t("activityHint")} defaultValue={facility?.activityAr ?? ""} maxLength={200} dir="rtl" {...form.field("activityAr")} />
        <Field label={t("address")} hint={t("addressHint")} defaultValue={facility?.address ?? ""} maxLength={300} {...form.field("address")} />
        <Field label={t("addressAr")} hint={t("addressHint")} defaultValue={facility?.addressAr ?? ""} maxLength={300} dir="rtl" {...form.field("addressAr")} />
        {editing ? (
          <Select name="isActive" label={t("stateCol")} hint={t("stateHint")} defaultValue={facility?.isActive === false ? "false" : "true"}>
            <option value="true">{t("state.active")}</option>
            <option value="false">{t("state.retired")}</option>
          </Select>
        ) : null}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t("sites")} hint={t("sitesHint")} defaultValue={facility?.sites ?? ""} maxLength={500} {...form.field("sites")} />
        <Field label={t("sitesAr")} hint={t("sitesHint")} defaultValue={facility?.sitesAr ?? ""} maxLength={500} dir="rtl" {...form.field("sitesAr")} />
      </div>
      <FormFooter form={form} submit={editing ? t("save") : t("create")} cancel={{ label: common("cancel"), onClick: () => router.back() }} className="flex flex-wrap justify-end gap-3" />
    </form>
  );
}
