"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Alert, Button, Field, Select } from "@/components/ui";
import { api } from "@/lib/api";

// Open a new cohort of this programme: an open (public) one at the programme's price or an override, or a
// contract one sold to a facility for an agreed amount.
export function CohortForm({ programId, facilities }: { programId: string; facilities: { id: string; name: string }[] }) {
  const t = useTranslations("programs");
  const common = useTranslations("common");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState("Open");
  const [facilityId, setFacilityId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const num = (name: string) => (text(name) ? Number(text(name)) : null);
    setBusy(true);
    setError(null);
    // A registered facility brings its own names; the cohort then shows in its portal.
    const facility = type === "Contract" && facilityId ? await api.get<{ name: string; nameAr?: string | null }>(`facilities/${facilityId}`) : null;
    const result = facility && !facility.success ? facility : await api.post("cohorts", {
      programId, type, status: text("status"), startDate: text("startDate"), endDate: text("endDate"),
      location: text("location") || null, locationAr: text("locationAr") || null, capacity: num("capacity"),
      fee: type === "Open" ? num("fee") : null,
      facilityName: type === "Contract" ? facility?.data?.name ?? (text("facilityName") || null) : null,
      facilityNameAr: type === "Contract" ? facility?.data ? facility.data.nameAr ?? null : text("facilityNameAr") || null : null,
      facilityId: type === "Contract" ? facilityId || null : null,
      contractAmount: type === "Contract" ? num("contractAmount") : null,
      trainerIds: [],
    });
    setBusy(false);
    if (!result.success) return setError(Object.values(result.errors ?? {}).flat()[0] ?? result.message ?? common("error"));
    setOpen(false);
    router.refresh();
  }

  if (!open) return <Button variant="outline" size="sm" onClick={() => setOpen(true)}>{t("addCohort")}</Button>;
  return (
    <form onSubmit={submit} className="flex flex-col gap-4" style={{ marginTop: 12 }}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label={t("cohortType")} value={type} onChange={(e) => setType(e.target.value)}>
          <option value="Open">{t("cohortTypes.Open")}</option>
          <option value="Contract">{t("cohortTypes.Contract")}</option>
        </Select>
        <Select name="status" label={t("statusCol")} defaultValue="Planned">
          {["Planned", "Open", "InProgress", "Completed", "Cancelled"].map((s) => <option key={s} value={s}>{t(`cohortStatuses.${s}`)}</option>)}
        </Select>
        <Field name="startDate" label={t("start")} type="date" required dir="ltr" />
        <Field name="endDate" label={t("end")} type="date" required dir="ltr" />
        <Field name="locationAr" label={t("locationAr")} dir="rtl" maxLength={200} />
        <Field name="location" label={t("location")} dir="ltr" maxLength={200} />
        <Field name="capacity" label={t("capacity")} type="number" min={1} dir="ltr" />
        {type === "Open" ? (
          <Field name="fee" label={t("cohortFee")} type="number" min={0} step="0.01" dir="ltr" hint={t("cohortFeeHint")} />
        ) : (
          <>
            <Select label={t("cohortFacility")} hint={t("cohortFacilityHint")} value={facilityId} onChange={(e) => setFacilityId(e.target.value)}>
              <option value="">{t("cohortFacilityOther")}</option>
              {facilities.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </Select>
            {facilityId ? null : <><Field name="facilityNameAr" label={t("facilityAr")} dir="rtl" maxLength={200} />
            <Field name="facilityName" label={t("facility")} dir="ltr" maxLength={200} /></>}
            <Field name="contractAmount" label={t("contractAmount")} type="number" min={0} step="0.01" dir="ltr" />
          </>
        )}
      </div>
      {error ? <Alert>{error}</Alert> : null}
      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => setOpen(false)}>{common("cancel")}</Button>
        <Button type="submit" disabled={busy}>{busy ? common("loading") : t("createCohort")}</Button>
      </div>
    </form>
  );
}
