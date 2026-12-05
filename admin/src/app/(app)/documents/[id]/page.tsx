import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Card, Detail, PageHead, StatusBadge } from "@/components/ui";
import { day } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { DocumentActions } from "./document-actions";

// The detail rows are data for <Detail>, which keys each row when it renders it.
/* eslint-disable react/jsx-key */

type Details = {
  id: string;
  kind: string;
  kindName: string;
  kindNameAr: string;
  title: string;
  titleAr?: string | null;
  holderName: string;
  holderNameAr?: string | null;
  summary?: string | null;
  summaryAr?: string | null;
  sourceFileId?: string | null;
  number?: string | null;
  verifyCode?: string | null;
  verifyUrl?: string | null;
  status: string;
  issuedAt?: string | null;
  expiresAt?: string | null;
  withdrawnAt?: string | null;
  withdrawalReason?: string | null;
};

export default async function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await currentUser();
  if (!me.permissions.includes("documents.view")) notFound();
  const can = { draft: me.permissions.includes("documents.draft"), approve: me.permissions.includes("documents.approve") };

  const { id } = await params;
  const [t, nav, result] = await Promise.all([
    getTranslations("document"),
    getTranslations("nav"),
    backendGet<Details>(`documents/${id}`),
  ]);
  if (!result.success || !result.data) notFound();
  const d = result.data;

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title={d.title}
        subtitle={<span className="font-mono text-[13px]" dir="ltr">{d.number ?? t("draftNumber")}</span>}
        actions={<DocumentActions id={d.id} status={d.status} can={can} />}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card title={nav("documents")} extra={<StatusBadge status={d.status} label={t(`status.${d.status}`)} />}>
          <Detail
            items={[
              [t("kindLabel"), t(`kindNames.${d.kind}`, { defaultValue: d.kindName })],
              [t("holder"), d.holderName],
              [t("holderAr"), d.holderNameAr ? <span dir="rtl">{d.holderNameAr}</span> : null],
              [t("titleAr"), d.titleAr ? <span dir="rtl">{d.titleAr}</span> : null],
              [t("summary"), d.summary ? <span className="whitespace-pre-line">{d.summary}</span> : null],
              [t("summaryAr"), d.summaryAr ? <span className="whitespace-pre-line" dir="rtl">{d.summaryAr}</span> : null],
              [t("sourceFile"), d.sourceFileId ? (
                <a href={`/api/backend/files/${d.sourceFileId}`} target="_blank" rel="noreferrer" className="text-accent-ink hover:underline">{t("openFile")}</a>
              ) : null],
              [t("issuedAt"), <span className="font-mono">{day(d.issuedAt)}</span>],
              [t("expiresAt"), d.expiresAt ? <span className="font-mono">{day(d.expiresAt)}</span> : null],
              [t("withdrawnAt"), d.withdrawnAt ? <span className="font-mono">{day(d.withdrawnAt)}</span> : null],
              [t("withdrawalReason"), d.withdrawalReason],
            ]}
          />
        </Card>

        <Card title={t("verification")}>
          {d.verifyCode ? (
            <div className="flex flex-col gap-3 text-sm">
              <p className="text-ink-muted">{t("verificationHint")}</p>
              <p className="font-mono text-lg tracking-widest text-heading" dir="ltr">{d.verifyCode}</p>
              {d.verifyUrl ? <a href={d.verifyUrl} target="_blank" rel="noreferrer" className="text-accent-ink hover:underline" dir="ltr">{d.verifyUrl}</a> : null}
            </div>
          ) : (
            <p className="text-sm text-ink-muted">{t("verificationPending")}</p>
          )}
        </Card>
      </div>
    </div>
  );
}
