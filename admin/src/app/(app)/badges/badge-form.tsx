"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

import { FormFooter, useForm, type Values } from "@/components/form";
import { Field, Select, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";
import { badgeTypes } from "./badge-type";

export type FacilityOption = { id: string; name: string };

// Draft a badge: the holder, the field, and the scope in both languages. The eight conditions and their evidence come
// next, on the badge itself; nothing can be submitted until all eight are attached.
export function BadgeForm({ facilities }: { facilities: FacilityOption[] }) {
  const t = useTranslations("badge");
  const common = useTranslations("common");
  const router = useRouter();

  const form = useForm<{ id: string }>({
    fields: ["facilityId", "type", "scope", "scopeAr"],
    check: (values: Values) => ({
      facilityId: rules.required(values.facilityId),
      type: rules.required(values.type),
      scope: rules.maxLength(values.scope, 500),
      scopeAr: rules.maxLength(values.scopeAr, 500),
    }),
    success: t("draftSaved"),
  });

  return (
    <form
      onSubmit={form.handle(async (values) => api.post<{ id: string }>("badges", {
        facilityId: values.facilityId,
        type: values.type,
        scope: (values.scope ?? "").trim() || null,
        scopeAr: (values.scopeAr ?? "").trim() || null,
      }), (data) => {
        // The badge is drafted: the conditions live on its own page, so that is where the officer goes next.
        if (!data?.id) return;
        router.push(`/badges/${data.id}`);
        router.refresh();
      })}
      className="flex flex-col gap-5"
      noValidate
    >
      <Select label={t("facility")} required defaultValue="" hint={t("facilityHint")} {...form.field("facilityId")}>
        <option value="" disabled>{t("chooseFacility")}</option>
        {facilities.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
      </Select>
      <Select label={t("field")} required defaultValue="Ims" hint={t("typeHint")} {...form.field("type")}>
        {badgeTypes.map((x) => <option key={x} value={x}>{t(`type.${x}`)}</option>)}
      </Select>
      <Field label={t("scope")} hint={t("scopeHint")} maxLength={500} {...form.field("scope")} />
      <Textarea label={t("scopeAr")} hint={t("scopeHint")} dir="rtl" maxLength={500} {...form.field("scopeAr")} />
      <p className="rounded-lg bg-surface-sunken px-4 py-3 text-sm text-ink-muted">{t("afterSave")}</p>
      <FormFooter form={form} submit={t("saveDraft")} cancel={{ label: common("cancel"), onClick: () => router.push("/badges") }} />
    </form>
  );
}
