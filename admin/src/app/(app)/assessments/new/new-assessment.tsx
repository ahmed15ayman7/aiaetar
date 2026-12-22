"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

import { FormFooter, useForm } from "@/components/form";
import { Field, Select } from "@/components/ui";
import { api } from "@/lib/api";
import { assessmentTypes, projectStages } from "@/lib/quality";
import * as rules from "@/lib/rules";

// Opens the assessment; its 78 items are answered on its own page.
export function NewAssessment({ facilities, auditor, today }: { facilities: { id: string; name: string }[]; auditor: string; today: string }) {
  const t = useTranslations("assessments");
  const common = useTranslations("common");
  const router = useRouter();
  const form = useForm<{ id: string }>({
    fields: ["facilityId", "type", "stage", "auditDate", "leadAuditor"],
    check: (v) => ({
      facilityId: rules.required(v.facilityId),
      auditDate: rules.required(v.auditDate),
      leadAuditor: rules.first(rules.required(v.leadAuditor), rules.maxLength(v.leadAuditor, 200)),
    }),
    success: t("opened"),
  });
  return (
    <form className="flex flex-col gap-5" noValidate onSubmit={form.handle((v) => api.post<{ id: string }>("assessments", v), (d) => { if (d) router.push(`/assessments/${d.id}`); })}>
      <div className="form-grid">
        <Select label={t("facility")} required defaultValue="" {...form.field("facilityId")}>
          <option value="" disabled>{t("chooseFacility")}</option>
          {facilities.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </Select>
        <Select label={t("typeLabel")} {...form.field("type")}>{assessmentTypes.map((x) => <option key={x} value={x}>{t(`type.${x}`)}</option>)}</Select>
        <Select label={t("stageLabel")} {...form.field("stage")}>{projectStages.map((x) => <option key={x} value={x}>{t(`stage.${x}`)}</option>)}</Select>
        <Field label={t("auditDate")} type="date" required defaultValue={today} {...form.field("auditDate")} />
        <Field label={t("leadAuditor")} required maxLength={200} defaultValue={auditor} {...form.field("leadAuditor")} />
      </div>
      <FormFooter form={form} submit={t("open")} cancel={{ label: common("cancel"), onClick: () => router.push("/assessments") }} />
    </form>
  );
}
