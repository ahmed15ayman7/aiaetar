"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Dialog } from "@/components/dialog";
import { FormFooter, useForm } from "@/components/form";
import { Button, Select } from "@/components/ui";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";

export type ContractCohort = {
  id: string; code: string; programTitle: string; startDate: string; endDate: string; facilityId?: string | null; facilityName?: string | null;
};
type Facility = { id: string; name: string };

export function LinkFacility({ cohort, facilities }: { cohort: ContractCohort; facilities: Facility[] }) {
  const t = useTranslations("facilityCohorts");
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" variant="outline" aria-label={t(cohort.facilityId ? "changeOf" : "linkOf", { code: cohort.code })} onClick={() => setOpen(true)}>{t(cohort.facilityId ? "change" : "link")}</Button>
      <Dialog open={open} onClose={() => setOpen(false)} tone="info" title={cohort.programTitle} body={<><bdi className="ai-mono">{cohort.code}</bdi>{cohort.facilityName ? ` · ${cohort.facilityName}` : ""}</>}>
        {open ? <LinkForm cohort={cohort} facilities={facilities} close={() => setOpen(false)} /> : null}
      </Dialog>
    </>
  );
}

function LinkForm({ cohort, facilities, close }: { cohort: ContractCohort; facilities: Facility[]; close: () => void }) {
  const t = useTranslations("facilityCohorts");
  const common = useTranslations("common");
  const router = useRouter();
  const linked = Boolean(cohort.facilityId);
  // The linked facility stays in the list even when it is retired, so opening the dialog never looks unlinked.
  const known = !linked || facilities.some((f) => f.id === cohort.facilityId);
  const options = known ? facilities : [{ id: cohort.facilityId!, name: cohort.facilityName ?? "" }, ...facilities];
  const form = useForm({
    fields: ["facilityId"], idPrefix: "link", success: t("saved"),
    check: (v): Record<string, rules.RuleError> => ({ facilityId: linked ? null : rules.required(v.facilityId) }),
  });
  return (
    <form noValidate className="flex flex-col gap-4" onSubmit={form.handle((v) => api.put(`cohorts/${cohort.id}/facility`, { facilityId: v.facilityId || null }), () => { close(); router.refresh(); })}>
      <Select label={t("facility")} hint={t("hint")} required={!linked} defaultValue={cohort.facilityId ?? ""} {...form.field("facilityId")}>
        <option value="">{t(linked ? "unlink" : "choose")}</option>
        {options.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
      </Select>
      <FormFooter form={form} submit={common("save")} cancel={{ label: common("cancel"), onClick: close }} />
    </form>
  );
}
