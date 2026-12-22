"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { FormFooter, useForm } from "@/components/form";
import { Field, Select, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import { findingClasses, itemNumber, type Finding, type Item } from "@/lib/quality";
import * as rules from "@/lib/rules";

// One form for a finding: on its own (it picks the facility), inside an assessment (it picks the item), or editing an
// open one, where the class and what it hangs on stay as they were recorded.
export function FindingForm({ facilities, assessment, finding, onDone, onCancel }: {
  facilities?: { id: string; name: string }[];
  assessment?: { id: string; facilityId: string; items: Item[]; position?: number };
  finding?: Finding;
  onDone: (finding: Finding) => void;
  onCancel?: () => void;
}) {
  const t = useTranslations("findings");
  const a = useTranslations("assessments");
  const common = useTranslations("common");
  const [kind, setKind] = useState<string>(finding?.class ?? "Major");
  const dated = kind === "Major" || kind === "Minor";
  const form = useForm<Finding>({
    fields: ["facilityId", "itemPosition", "class", "requirement", "evidence", "responsible", "dueOn"],
    check: (v) => ({
      facilityId: facilities ? rules.required(v.facilityId) : null,
      requirement: rules.first(rules.required(v.requirement), rules.maxLength(v.requirement, 500)),
      evidence: rules.first(rules.required(v.evidence), rules.maxLength(v.evidence, 2000)),
      responsible: rules.first(rules.required(v.responsible), rules.maxLength(v.responsible, 200)),
      dueOn: dated ? rules.required(v.dueOn) : null,
    }),
    success: common("saved"),
    // Inside an assessment the same form opens for one item after another: a draft of one is not the next one's.
    draft: !assessment && !finding,
  });
  return (
    <form className="flex flex-col gap-5" noValidate onSubmit={form.handle((v) => {
      const body = { requirement: v.requirement, evidence: v.evidence, responsible: v.responsible, dueOn: v.dueOn || null };
      return finding
        ? api.put<Finding>(`findings/${finding.id}`, body)
        : api.post<Finding>("findings", { ...body, class: v.class, facilityId: assessment?.facilityId ?? v.facilityId, assessmentId: assessment?.id ?? null, itemPosition: v.itemPosition ? Number(v.itemPosition) : null });
    }, (d) => { if (d) onDone(d); })}>
      <div className="form-grid">
        {facilities ? (
          <Select label={t("facility")} required defaultValue="" {...form.field("facilityId")}>
            <option value="" disabled>{a("chooseFacility")}</option>
            {facilities.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </Select>
        ) : null}
        {assessment ? (
          <Select label={t("item")} defaultValue={assessment.position ?? ""} {...form.field("itemPosition")}>
            <option value="">{t("noItem")}</option>
            {assessment.items.map((x) => <option key={x.position} value={x.position}>{itemNumber(x.position)} · {x.text}</option>)}
          </Select>
        ) : null}
        {finding ? null : (
          <Select label={t("classLabel")} value={kind} {...form.field("class")} onChange={(e) => setKind(e.target.value)}>
            {findingClasses.map((x) => <option key={x} value={x}>{t(`class.${x}`)}</option>)}
          </Select>
        )}
        <Field label={t("requirement")} required maxLength={500} hint={t("requirementHint")} defaultValue={finding?.requirement} {...form.field("requirement")} />
        <Field label={t("responsible")} required maxLength={200} defaultValue={finding?.responsible} {...form.field("responsible")} />
        <Field label={t("dueOn")} type="date" required={dated} defaultValue={finding?.dueOn ?? ""} {...form.field("dueOn")} />
      </div>
      <Textarea label={t("evidence")} required maxLength={2000} rows={3} hint={t("evidenceHint")} defaultValue={finding?.evidence} {...form.field("evidence")} />
      <FormFooter form={form} submit={finding ? common("save") : t("new")} cancel={onCancel ? { label: common("cancel"), onClick: onCancel } : undefined} />
    </form>
  );
}
