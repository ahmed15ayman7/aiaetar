import { FileText } from "lucide-react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { PageHead, StatusBadge, buttonClass } from "@/components/ui";
import type { Measurement } from "@/lib/quality";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { MeasurementForm } from "./measurement-form";

export default async function MeasurementPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await currentUser();
  if (!me.permissions.includes("quality.view")) notFound();
  const { id } = await params;
  const [t, nav, result] = await Promise.all([getTranslations("assessments"), getTranslations("nav"), backendGet<Measurement>(`assessments/${id}/measurement`)]);
  const m = result.data;
  if (!m) notFound();
  return (
    <>
      <PageHead
        title={m.facilityName}
        sub={<>{t("measurement.sub")} · <bdi className="ai-mono" dir="ltr">{m.number} · Rev.{String(m.revision).padStart(2, "0")}</bdi> <StatusBadge status={m.closedAt ? "Closed" : "Pending"} label={t(m.closedAt ? "measurement.closed" : "measurement.inProgress")} /></>}
        crumbs={[[nav("departmentQuality"), "/departments/quality"], [nav("assessments"), "/assessments"], [m.assessmentNumber, `/assessments/${id}`], [m.number]]}
        actions={<a href={`/api/backend/assessments/${id}/measurement/report`} target="_blank" rel="noreferrer" className={buttonClass("outline")}><FileText className="ai-icon" aria-hidden />{t("report")}</a>}
      />
      {/* Closing it or opening it again starts the form over from the server's copy. */}
      <MeasurementForm key={`${m.revision}${m.closedAt}`} initial={m} manage={me.permissions.includes("quality.manage")} />
    </>
  );
}
