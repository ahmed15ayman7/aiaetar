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
  holdingId?: string | null;
  contractNumber?: string | null;
  contractStartsOn?: string | null;
  contractEndsOn?: string | null;
  isActive?: boolean;
};
export type Holding = { id: string; name: string; logoFileId?: string | null };

const optional = ["nameAr", "commercialRegister", "email", "phone", "activity", "activityAr", "address", "addressAr", "sites", "sitesAr", "holdingId", "contractNumber", "contractStartsOn", "contractEndsOn"] as const;

// Register a facility or edit one. English is the required name; the Arabic one is what the Arabic UI and the
// certificate snapshots show. The backend re-checks the duplicate commercial register, so its errorCode decides.
export function FacilityForm({ facility, holdings }: { facility?: Facility; holdings: Holding[] }) {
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
      contractNumber: rules.maxLength(values.contractNumber, 50),
      contractEndsOn: rules.endBeforeStart(values.contractStartsOn ?? "", values.contractEndsOn ?? ""),
    };
  }

  const form = useForm<{ id: string }>({
    fields: ["name", ...optional],
    check,
    success: editing ? t("saved") : t("created"),
    autosave: editing,
  });

  return (
    <form
      className="flex flex-col gap-5"
      noValidate
      onSubmit={form.handle(async (values, data) => {
        const text = (name: string) => (values[name] ?? "").trim();
        const body = {
          name: text("name"),
          ...Object.fromEntries(optional.map((name) => [name, text(name) || null])),
        };
        return editing
          ? api.put<{ id: string }>(`facilities/${facility?.id}`, { ...body, isActive: data.get("isActive") === "true" })
          : api.post<{ id: string }>("facilities", body);
      }, (data) => router.push(`/facilities/${data?.id ?? facility?.id}`))}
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
        <Select label={t("holding")} hint={t("holdingHint")} defaultValue={facility?.holdingId ?? ""} {...form.field("holdingId")}>
          <option value="">{t("noHolding")}</option>
          {holdings.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
        </Select>
        <Field label={t("contractNumber")} hint={t("contractHint")} defaultValue={facility?.contractNumber ?? ""} maxLength={50} dir="ltr" {...form.field("contractNumber")} />
        <Field label={t("contractStartsOn")} type="date" defaultValue={facility?.contractStartsOn ?? ""} {...form.field("contractStartsOn")} />
        <Field label={t("contractEndsOn")} type="date" defaultValue={facility?.contractEndsOn ?? ""} {...form.field("contractEndsOn")} />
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
