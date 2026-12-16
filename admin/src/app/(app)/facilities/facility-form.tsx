"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Alert, Button, Field, Select } from "@/components/ui";
import { api } from "@/lib/api";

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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const editing = Boolean(facility?.id);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const body = {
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
      ...(editing ? { isActive: form.get("isActive") === "true" } : {}),
    };
    setBusy(true);
    setError(null);
    const result = editing ? await api.put<{ id: string }>(`facilities/${facility?.id}`, body) : await api.post<{ id: string }>("facilities", body);
    setBusy(false);
    if (!result.success) {
      return setError(Object.values(result.errors ?? {}).flat()[0] ?? result.message ?? common("error"));
    }
    router.push(`/facilities/${result.data?.id ?? facility?.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="name" label={t("name")} defaultValue={facility?.name} required maxLength={200} />
        <Field name="nameAr" label={t("nameAr")} defaultValue={facility?.nameAr ?? ""} maxLength={200} dir="rtl" />
        <Field name="commercialRegister" label={t("commercialRegister")} hint={t("commercialRegisterHint")} defaultValue={facility?.commercialRegister ?? ""} maxLength={50} dir="ltr" />
        <Field name="email" label={t("email")} type="email" defaultValue={facility?.email ?? ""} dir="ltr" />
        <Field name="phone" label={t("phone")} defaultValue={facility?.phone ?? ""} dir="ltr" />
        <Field name="activity" label={t("activity")} defaultValue={facility?.activity ?? ""} maxLength={200} />
        <Field name="activityAr" label={t("activityAr")} defaultValue={facility?.activityAr ?? ""} maxLength={200} dir="rtl" />
        <Field name="address" label={t("address")} defaultValue={facility?.address ?? ""} maxLength={300} />
        <Field name="addressAr" label={t("addressAr")} defaultValue={facility?.addressAr ?? ""} maxLength={300} dir="rtl" />
        {editing ? (
          <Select name="isActive" label={t("stateCol")} defaultValue={facility?.isActive === false ? "false" : "true"}>
            <option value="true">{t("state.active")}</option>
            <option value="false">{t("state.retired")}</option>
          </Select>
        ) : null}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="sites" label={t("sites")} hint={t("sitesHint")} defaultValue={facility?.sites ?? ""} maxLength={500} />
        <Field name="sitesAr" label={t("sitesAr")} hint={t("sitesHint")} defaultValue={facility?.sitesAr ?? ""} maxLength={500} dir="rtl" />
      </div>
      {error ? <Alert>{error}</Alert> : null}
      <div className="flex flex-wrap justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.back()}>{common("cancel")}</Button>
        <Button type="submit" disabled={busy}>{busy ? common("loading") : editing ? t("save") : t("create")}</Button>
      </div>
    </form>
  );
}
