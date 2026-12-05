"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Alert, Button, Field, Select, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import { badgeTypes } from "./badge-type";

export type FacilityOption = { id: string; name: string };

// Draft a badge: the holder, the field, and the scope in both languages. The eight conditions and their evidence come
// next, on the badge itself; nothing can be submitted until all eight are attached.
export function BadgeForm({ facilities }: { facilities: FacilityOption[] }) {
  const t = useTranslations("badge");
  const common = useTranslations("common");
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    setBusy(true);
    setError(null);
    const result = await api.post<{ id: string }>("badges", {
      facilityId: text("facilityId"),
      type: text("type"),
      scope: text("scope") || null,
      scopeAr: text("scopeAr") || null,
    });
    setBusy(false);
    if (!result.success) return setError(Object.values(result.errors ?? {}).flat()[0] ?? result.message ?? common("error"));
    router.push(`/badges/${result.data?.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <Select name="facilityId" label={t("facility")} required defaultValue="">
        <option value="" disabled>{t("chooseFacility")}</option>
        {facilities.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
      </Select>
      <Select name="type" label={t("field")} required defaultValue="Ims">
        {badgeTypes.map((x) => <option key={x} value={x}>{t(`type.${x}`)}</option>)}
      </Select>
      <Field name="scope" label={t("scope")} hint={t("scopeHint")} maxLength={500} />
      <Textarea name="scopeAr" label={t("scopeAr")} hint={t("scopeHint")} dir="rtl" maxLength={500} />
      <p className="rounded-lg bg-surface-sunken px-4 py-3 text-sm text-ink-muted">{t("afterSave")}</p>
      {error ? <Alert>{error}</Alert> : null}
      <div className="flex flex-wrap justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.push("/badges")}>{common("cancel")}</Button>
        <Button type="submit" disabled={busy}>{busy ? common("loading") : t("saveDraft")}</Button>
      </div>
    </form>
  );
}
