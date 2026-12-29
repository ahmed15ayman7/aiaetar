import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { DeleteButton } from "@/components/delete-button";
import { Card, Detail, PageHead, StatusBadge } from "@/components/ui";
import { day, dateTime } from "@/lib/format";
import { itemNumber, type Finding } from "@/lib/quality";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { FindingActions } from "./finding-actions";

// The detail rows are data for <Detail>, which keys each row when it renders it.
/* eslint-disable react/jsx-key */

export default async function FindingPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await currentUser();
  if (!me.permissions.includes("quality.view")) notFound();
  const { id } = await params;
  const [t, nav, result] = await Promise.all([getTranslations("findings"), getTranslations("nav"), backendGet<Finding>(`findings/${id}`)]);
  const f = result.data;
  if (!f) notFound();
  const manage = me.permissions.includes("quality.manage");
  return (
    <>
      <PageHead
        title={<bdi className="ai-mono" dir="ltr">{f.number}</bdi>}
        sub={<>{f.facilityName} <StatusBadge status={f.class} label={t(`class.${f.class}`)} /> <StatusBadge status={f.status} label={t(`status.${f.status}`)} /></>}
        crumbs={[[nav("departmentQuality"), "/departments/quality"], [nav("findings"), "/findings"], [f.number]]}
        actions={manage && f.status === "Open" && !f.resolvedAt ? <DeleteButton path={`findings/${id}`} back="/findings" /> : null}
      />
      <Card title={t("details")}>
        <Detail items={[
          [t("requirement"), f.requirement],
          [t("evidence"), <span style={{ whiteSpace: "pre-line" }}>{f.evidence}</span>],
          [t("responsible"), f.responsible],
          [t("department"), f.department],
          [t("dueOn"), <span className={f.overdue ? "text-revoked" : ""}><span className="ai-mono">{day(f.dueOn)}</span>{f.overdue ? ` · ${t("overdue")}` : ""}</span>],
          [t("assessment"), f.assessmentId ? <Link href={`/assessments/${f.assessmentId}`} className="ai-mono text-accent-ink underline" dir="ltr">{f.assessmentNumber}</Link> : null],
          [t("item"), f.itemPosition ? <><span className="ai-mono">{itemNumber(f.itemPosition)}</span> · {f.itemText}</> : null],
          [t("resolution"), f.resolution ? <span style={{ whiteSpace: "pre-line" }}>{f.resolution}</span> : null],
          [t("proof"), f.resolutionFileId ? <a href={`/api/backend/files/${f.resolutionFileId}`} target="_blank" rel="noreferrer" className="text-accent-ink underline">{t("openProof")}</a> : null],
          [t("verificationNote"), f.verificationNote],
          [t("createdAt"), <span className="ai-mono">{dateTime(f.createdAt)}</span>],
          [t("closedAt"), f.closedAt ? <span className="ai-mono">{dateTime(f.closedAt)}</span> : null],
        ]} />
      </Card>
      {manage ? <FindingActions key={f.status} finding={f} /> : null}
    </>
  );
}
