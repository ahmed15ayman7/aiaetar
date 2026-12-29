import { BadgeArt } from "@/components/badge-art";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Card, Detail, PageHead, StatusBadge } from "@/components/ui";
import { day } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { BadgeActions } from "./badge-actions";
import { BadgeConditions, type Condition } from "./badge-conditions";
import { DeleteButton } from "@/components/delete-button";
import { TextEditor } from "@/components/text-editor";

// The detail rows are data for <Detail>, which keys each row when it renders it.
/* eslint-disable react/jsx-key */

type Details = {
  id: string;
  facilityId: string;
  facilityName: string;
  facilityNameAr: string;
  type: string;
  typeName: string;
  scope?: string | null;
  scopeAr?: string | null;
  number?: string | null;
  verifyCode?: string | null;
  verifyUrl?: string | null;
  status: string;
  currentVersion: number;
  issuedAt?: string | null;
  expiresAt?: string | null;
  suspensionReason?: string | null;
  withdrawalRemovalDueAt?: string | null;
  removalConfirmedAt?: string | null;
  conditions: Condition[];
};

// One badge: its identity, the eight conditions with their evidence, and the lifecycle. Approval needs the second
// factor and a different person from the one who prepared it; the backend enforces both.
export default async function BadgePage({ params }: { params: Promise<{ id: string }> }) {
  const me = await currentUser();
  if (!me.permissions.includes("badges.view")) notFound();
  const can = { draft: me.permissions.includes("badges.draft"), approve: me.permissions.includes("badges.approve") };

  const { id } = await params;
  const [t, nav, result] = await Promise.all([
    getTranslations("badge"),
    getTranslations("nav"),
    backendGet<Details>(`badges/${id}`),
  ]);
  if (!result.success || !result.data) notFound();
  const b = result.data;
  const complete = b.conditions.filter((c) => c.isComplete).length;
  const field = t(`type.${b.type}`, { defaultValue: b.typeName });

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title={`${b.facilityName} · ${field}`}
        subtitle={<span className="ai-mono" dir="ltr">{b.number ?? t("draftNumber")}</span>}
        actions={<>{can.draft && b.status === "Draft" ? (
          <>
            <TextEditor path={`badges/${b.id}`} title={t("scope")} fields={[{ name: "scope", label: t("scope"), value: b.scope, max: 500 }, { name: "scopeAr", label: t("scopeAr"), value: b.scopeAr, max: 500, rtl: true, long: true }]} />
            <DeleteButton path={`badges/${b.id}`} back="/badges" />
          </>
        ) : null}<BadgeActions id={b.id} status={b.status} complete={complete} removalConfirmed={Boolean(b.removalConfirmedAt)} can={can} /></>}
      />

      <p className="notice" style={{ margin: 0 }}>{t("wordingNotice")}</p>

      {b.status === "Suspended" ? (
        <p className="rounded-lg bg-suspended-bg px-4 py-3 text-sm text-suspended">{t("suspendedNotice", { reason: b.suspensionReason ?? "—" })}</p>
      ) : null}
      {b.status === "Withdrawn" ? (
        <p className="rounded-lg bg-superseded-bg px-4 py-3 text-sm text-superseded">
          {b.removalConfirmedAt ? t("removalDone", { date: day(b.removalConfirmedAt) }) : t("removalDue", { date: day(b.withdrawalRemovalDueAt) })}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          <Card title={nav("badges")} extra={<StatusBadge status={b.status} label={t(`status.${b.status}`)} />}>
            <div className="badge-stage" style={{ marginBottom: 16 }}><BadgeArt type={b.type} size={150} label={field} /></div>
            <Detail
              items={[
                [t("facility"), b.facilityName],
                [t("facilityAr"), b.facilityNameAr ? <span dir="rtl">{b.facilityNameAr}</span> : null],
                [t("field"), field],
                [t("scope"), b.scope],
                [t("scopeAr"), b.scopeAr ? <span dir="rtl">{b.scopeAr}</span> : null],
                [t("number"), b.number ? <span className="font-mono" dir="ltr">{b.number}</span> : null],
                [t("version"), <span className="font-mono">v{b.currentVersion}</span>],
                [t("issuedAt"), <span className="font-mono">{day(b.issuedAt)}</span>],
                [t("expiresAt"), <span className="font-mono">{day(b.expiresAt)}</span>],
              ]}
            />
          </Card>

          <Card title={t("conditionsTitle")} extra={<span className="font-mono text-sm text-ink-muted">{t("conditionsCount", { done: complete })}</span>}>
            <BadgeConditions badgeId={b.id} conditions={b.conditions} editable={can.draft && b.status === "Draft"} canAccept={can.draft} />
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card title={t("verification")}>
            {b.verifyCode ? (
              <div className="flex flex-col gap-3 text-sm">
                <p className="text-ink-muted">{t("verificationHint")}</p>
                <p className="font-mono text-lg tracking-widest text-heading" dir="ltr">{b.verifyCode}</p>
                {b.verifyUrl ? (
                  <a href={b.verifyUrl} target="_blank" rel="noreferrer" className="text-accent-ink hover:underline" dir="ltr">{b.verifyUrl}</a>
                ) : null}
              </div>
            ) : (
              <p className="text-sm text-ink-muted">{t("verificationPending")}</p>
            )}
          </Card>

          <Card title={t("lifecycle")}>
            <p className="text-sm text-ink-muted">{t("lifecycleHint")}</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
