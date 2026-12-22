import { FileText } from "lucide-react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { DeleteButton } from "@/components/delete-button";
import { PageHead, StatusBadge, buttonClass } from "@/components/ui";
import type { Assessment } from "@/lib/quality";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { AssessmentForm } from "./assessment-form";

export default async function AssessmentPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await currentUser();
  if (!me.permissions.includes("quality.view")) notFound();
  const { id } = await params;
  const [t, nav, result] = await Promise.all([getTranslations("assessments"), getTranslations("nav"), backendGet<Assessment>(`assessments/${id}`)]);
  const a = result.data;
  if (!a) notFound();
  const manage = me.permissions.includes("quality.manage");
  return (
    <>
      <PageHead
        title={a.facilityName}
        sub={<>{t(`type.${a.type}`)} · <bdi className="ai-mono" dir="ltr">{a.number}</bdi> <StatusBadge status={a.status} label={t(`status.${a.status}`)} /></>}
        crumbs={[[nav("departmentQuality"), "/departments/quality"], [nav("assessments"), "/assessments"], [a.number]]}
        actions={
          <>
            {/* The report is a file from the API, not a page: a plain link, never prefetched. */}
            <a href={`/api/backend/assessments/${id}/report`} target="_blank" rel="noreferrer" className={buttonClass("outline")}><FileText className="ai-icon" aria-hidden />{t("report")}</a>
            {manage && a.status === "Draft" ? <DeleteButton path={`assessments/${id}`} back="/assessments" /> : null}
          </>
        }
      />
      {/* The status is part of the key: after a signature or a return the form starts over from the server's copy. */}
      <AssessmentForm key={`${id}${a.status}`} initial={a} can={{ manage, approve: me.permissions.includes("assessments.approve") }} />
    </>
  );
}
