import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Card, Detail, PageHead, StatusBadge } from "@/components/ui";
import { day } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import type { Department, FacilityAccount } from "@/lib/portal";
import { FacilityForm, type Facility, type Holding } from "../facility-form";
import { NewHolding } from "../new-holding";
import { FacilityActions } from "./facility-actions";
import { PortalSection } from "./portal-section";
import { LogoSection } from "./logo-section";
import { ManualSection, type Manuals } from "./manual-section";
import { DeleteButton } from "@/components/delete-button";
import { PromoteButton } from "@/components/promote-button";
import { inTestEnvironment } from "@/lib/server/environment";

// The detail rows are data for <Detail>, which keys each row when it renders it.
/* eslint-disable react/jsx-key */

type Details = Facility & { id: string; displayName: string; logoFileId?: string | null; createdAt: string; updatedAt: string };

// One facility: what the registry holds, in both languages, and the way to correct or retire it.
export default async function FacilityPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await currentUser();
  if (!me.permissions.includes("facilities.view")) notFound();
  const canManage = me.permissions.includes("facilities.manage");

  const { id } = await params;
  const [t, nav, result, manuals, inTest, holdings, accounts, departments] = await Promise.all([
    getTranslations("facility"),
    getTranslations("nav"),
    backendGet<Details>(`facilities/${id}`),
    backendGet<Manuals>(`facilities/${id}/manual`),
    inTestEnvironment(),
    backendGet<Holding[]>("holdings"),
    canManage ? backendGet<FacilityAccount[]>(`facilities/${id}/accounts`) : null,
    canManage ? backendGet<Department[]>(`facilities/${id}/departments`) : null,
  ]);
  if (!result.success || !result.data) notFound();
  const f = result.data;
  const holding = holdings.data?.find((h) => h.id === f.holdingId);

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title={f.displayName || f.name || ""}
        subtitle={<span className="font-mono text-[13px]" dir="ltr">{f.id}</span>}
        actions={canManage ? <>{inTest ? <PromoteButton kind="facilities" id={f.id} /> : null}{f.isActive ? <FacilityActions id={f.id} /> : null}<DeleteButton path={`facilities/${f.id}`} back="/facilities" /></> : null}
      />

      <Card title={nav("facilities")} extra={<StatusBadge status={f.isActive ? "Active" : "Inactive"} label={t(f.isActive ? "state.active" : "state.retired")} />}>
        <Detail
          items={[
            [t("name"), f.name ?? ""],
            [t("nameAr"), f.nameAr ? <span dir="rtl">{f.nameAr}</span> : null],
            [t("commercialRegister"), f.commercialRegister ? <span className="font-mono" dir="ltr">{f.commercialRegister}</span> : null],
            [t("activity"), f.activity],
            [t("activityAr"), f.activityAr ? <span dir="rtl">{f.activityAr}</span> : null],
            [t("sites"), f.sites],
            [t("sitesAr"), f.sitesAr ? <span dir="rtl">{f.sitesAr}</span> : null],
            [t("email"), f.email ? <bdi>{f.email}</bdi> : null],
            [t("phone"), f.phone ? <bdi className="font-mono" dir="ltr">{f.phone}</bdi> : null],
            [t("address"), f.address],
            [t("addressAr"), f.addressAr ? <span dir="rtl">{f.addressAr}</span> : null],
            [t("holding"), holding?.name],
            [t("contractNumber"), f.contractNumber ? <bdi className="font-mono">{f.contractNumber}</bdi> : null],
            [t("contractPeriod"), f.contractStartsOn || f.contractEndsOn ? <span className="font-mono">{day(f.contractStartsOn)} – {day(f.contractEndsOn)}</span> : null],
            [t("createdAt"), <span className="font-mono">{day(f.createdAt)}</span>],
            [t("updatedAt"), <span className="font-mono">{day(f.updatedAt)}</span>],
          ]}
        />
      </Card>

      <LogoSection
        canManage={canManage}
        logos={[
          { path: `facilities/${f.id}/logo`, name: f.displayName || f.name || "", fileId: f.logoFileId },
          ...(holding ? [{ path: `holdings/${holding.id}/logo`, name: holding.name, fileId: holding.logoFileId, holding: true }] : []),
        ]}
      />

      <ManualSection facilityId={f.id} initial={manuals.data ?? {}} canManage={canManage} />

      {accounts && departments ? <PortalSection facilityId={f.id} accounts={accounts.data ?? []} departments={departments.data ?? []} /> : null}

      {canManage ? (
        <Card title={t("editTitle")} extra={<NewHolding />}>
          <FacilityForm facility={f} holdings={holdings.data ?? []} />
        </Card>
      ) : null}
    </div>
  );
}
