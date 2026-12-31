import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import QRCode from "qrcode";
import type { ReactNode } from "react";

import { Card, Detail, PageHead, StatusBadge } from "@/components/ui";
import { day } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { CopyLink } from "@/components/copy-link";
import { QrCode } from "@/components/qr-code";
import { QrDownload } from "@/components/qr-download";
import { isUploaded, sourceFields } from "../document-kinds";
import { DocumentActions } from "./document-actions";
import { SourceFile } from "./source-file";
import { DeleteButton } from "@/components/delete-button";
import { PromoteButton } from "@/components/promote-button";
import { inTestEnvironment } from "@/lib/server/environment";
import { TextEditor } from "@/components/text-editor";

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
  sourceFileArId?: string | null;
  externalIssuer?: string | null;
  externalNumber?: string | null;
  externalIssuedOn?: string | null;
  externalUrl?: string | null;
  number?: string | null;
  verifyCode?: string | null;
  verifyUrl?: string | null;
  status: string;
  issuedAt?: string | null;
  expiresAt?: string | null;
  withdrawnAt?: string | null;
  withdrawalReason?: string | null;
};

type AuditEntry = { id: string; at: string; actorName?: string | null; action: string; changes: Record<string, (string | null)[]> };
type AuditPage = { items?: AuditEntry[] } | AuditEntry[];

const TABS = ["details", "preview", "audit"] as const;

export default async function DocumentPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const me = await currentUser();
  if (!me.permissions.includes("documents.view")) notFound();
  const can = { draft: me.permissions.includes("documents.draft"), approve: me.permissions.includes("documents.approve") };

  const [{ id }, { tab: asked }] = await Promise.all([params, searchParams]);
  const tab = TABS.find((x) => x === asked) ?? "details";
  const [t, nav, result, inTest] = await Promise.all([
    getTranslations("document"),
    getTranslations("nav"),
    backendGet<Details>(`documents/${id}`),
    inTestEnvironment(),
  ]);
  if (!result.success || !result.data) notFound();
  const d = result.data;
  // The record's own trail comes from the audit log, for people who may read it.
  const canAudit = me.permissions.includes("audit.view");
  const trail = canAudit ? await backendGet<AuditPage>(`audit?entity=Document&entityId=${encodeURIComponent(id)}&pageSize=50`) : null;
  const entries = trail?.success && trail.data ? (Array.isArray(trail.data) ? trail.data : (trail.data.items ?? [])) : [];
  const qr = d.verifyUrl ? await QRCode.toDataURL(d.verifyUrl, { margin: 1, width: 160, color: { dark: "#0c2c59" } }) : null;
  const external = d.kind === "ExternalCertificate";
  const replaceable = can.draft && d.status === "Draft" && isUploaded(d.kind);
  const stamp = d.status === "Withdrawn" ? t("stampWithdrawn") : d.status === "PendingApproval" ? t("stampPending") : d.status === "Issued" ? null : t("stampDraft");

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title={d.title}
        subtitle={<span className="font-mono text-[13px]" dir="ltr">{d.number ?? t("draftNumber")}</span>}
        actions={<>{can.draft && inTest ? <PromoteButton kind="documents" id={d.id} /> : null}{can.draft && d.status === "Draft" ? (
          <>
            <TextEditor
              path={`documents/${d.id}`}
              title={t("title")}
              fields={[
                { name: "title", label: t("title"), value: d.title, max: 200 },
                { name: "titleAr", label: t("titleAr"), value: d.titleAr, max: 200, rtl: true },
                { name: "summary", label: t(external ? "scope" : "summary"), value: d.summary, max: 4000, long: true },
                { name: "summaryAr", label: t(external ? "scopeAr" : "summaryAr"), value: d.summaryAr, max: 4000, rtl: true, long: true },
                ...(external ? [
                  { name: "externalIssuer", label: t("externalIssuer"), value: d.externalIssuer, max: 200 },
                  { name: "externalNumber", label: t("externalNumber"), value: d.externalNumber, max: 64 },
                  { name: "externalIssuedOn", label: t("externalIssuedOn"), value: d.externalIssuedOn, max: 10, type: "date" },
                  { name: "externalValidUntil", label: t("externalValidUntil"), value: d.expiresAt?.slice(0, 10), max: 10, type: "date" },
                  { name: "externalUrl", label: t("externalUrl"), value: d.externalUrl, max: 512, type: "url" },
                ] : []),
              ]}
            />
            <DeleteButton path={`documents/${d.id}`} back="/documents" />
          </>
        ) : null}<DocumentActions id={d.id} status={d.status} can={can} /></>}
      />

      <nav aria-label={t("view")} className="flex gap-2 text-sm">
        {TABS.map((x) => (
          <Link
            key={x}
            href={x === "details" ? `/documents/${d.id}` : `/documents/${d.id}?tab=${x}`}
            aria-current={tab === x ? "page" : undefined}
            className={`rounded-full px-3 py-1 ${tab === x ? "bg-navy text-on-navy" : "bg-surface-sunken text-ink hover:bg-line"}`}
          >
            {t(`tab${x[0].toUpperCase()}${x.slice(1)}`)}
          </Link>
        ))}
      </nav>

      {tab === "details" ? (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <Card title={nav("documents")} extra={<StatusBadge status={d.status} label={t(`status.${d.status}`)} />}>
            <Detail
              items={[
                [t("kindLabel"), t(`kindNames.${d.kind}`, { defaultValue: d.kindName })],
                [t("holder"), d.holderName],
                [t("holderAr"), d.holderNameAr ? <span dir="rtl">{d.holderNameAr}</span> : null],
                [t("titleAr"), d.titleAr ? <span dir="rtl">{d.titleAr}</span> : null],
                [t(external ? "scope" : "summary"), d.summary ? <span className="whitespace-pre-line">{d.summary}</span> : null],
                [t(external ? "scopeAr" : "summaryAr"), d.summaryAr ? <span className="whitespace-pre-line" dir="rtl">{d.summaryAr}</span> : null],
                [t("externalIssuer"), d.externalIssuer],
                [t("externalNumber"), d.externalNumber ? <bdi className="font-mono">{d.externalNumber}</bdi> : null],
                [t("externalIssuedOn"), d.externalIssuedOn ? <span className="font-mono">{day(d.externalIssuedOn)}</span> : null],
                [t("externalUrl"), d.externalUrl ? <a href={d.externalUrl} target="_blank" rel="noreferrer" className="break-all text-accent-ink hover:underline" dir="ltr">{d.externalUrl}</a> : external && d.status === "Draft" ? t("externalUrlLater") : null],
                ...sourceFields.map((field): [string, ReactNode] => [t(field), d[field] || replaceable ? (
                  <span className="flex flex-col items-start gap-2">
                    {d[field] ? <a href={`/api/backend/files/${d[field]}`} target="_blank" rel="noreferrer" className="text-accent-ink hover:underline">{t("openFile")}</a> : null}
                    {replaceable ? <SourceFile path={`documents/${d.id}`} field={field} /> : null}
                  </span>
                ) : null]),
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
                <p className="text-ink-muted">{t(d.status === "Issued" || d.status === "Withdrawn" ? "verificationHint" : external ? "verificationExternal" : "verificationDraft")}</p>
                {d.verifyUrl ? (
                  <>
                    <QrCode value={d.verifyUrl} logoSrc="/seal.png" caption={d.verifyCode} className="w-[160px]" />
                    <a href={d.verifyUrl} target="_blank" rel="noreferrer" className="break-all text-accent-ink hover:underline" dir="ltr">{d.verifyUrl}</a>
                    <span className="flex flex-wrap gap-3"><QrDownload url={d.verifyUrl} name={d.verifyCode} /><CopyLink url={d.verifyUrl} /></span>
                  </>
                ) : null}
              </div>
            ) : (
              <p className="text-sm text-ink-muted">{t("verificationPending")}</p>
            )}
          </Card>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <Card title={t("tabPreview")}>
            <div className="relative flex aspect-[297/210] flex-col items-center justify-center gap-3 overflow-hidden rounded-md border border-line bg-surface-sunken p-8 text-center">
              <span className="text-sm font-bold tracking-widest text-accent-ink">{t("previewIssuer")}</span>
              <span className="text-xs text-ink-muted">{t(`kindNames.${d.kind}`, { defaultValue: d.kindName })}</span>
              <span className="text-xs text-ink-muted">{t("previewHolder")}</span>
              <span className="text-2xl font-bold text-heading">{d.holderName}</span>
              <span className="text-sm text-ink">{d.title}</span>
              <span className="font-mono text-xs text-ink-muted" dir="ltr">{d.number ?? t("draftNumber")}</span>
              {qr ? (
                <div className="flex flex-col items-center gap-1">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a generated data URL */}
                  <img src={qr} alt={d.verifyUrl ?? ""} width={80} height={80} />
                  <span className="text-[11px] text-ink-muted">{t("previewVerify")}</span>
                </div>
              ) : null}
              {stamp ? (
                <span className="pointer-events-none absolute inset-x-0 bottom-14 flex items-center justify-center">
                  <span className="-rotate-12 rounded-md border-4 border-accent px-5 py-1 text-3xl font-black tracking-widest text-accent opacity-30">{stamp}</span>
                </span>
              ) : null}
            </div>
            <p className="mt-3 text-[13px] text-ink-muted">{t("previewNote")}</p>
          </Card>

          <div className="flex flex-col gap-6">
            {qr && d.verifyUrl ? (
              <Card title={t("verification")}>
                <div className="flex flex-col items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a generated data URL */}
                  <img src={qr} alt={d.verifyUrl} width={160} height={160} />
                  <code className="w-full break-all rounded-md bg-surface-sunken px-3 py-2 text-[13px]" dir="ltr">{d.verifyUrl}</code>
                  <CopyLink url={d.verifyUrl} />
                </div>
              </Card>
            ) : null}
            <Card title={t("tabAudit")}>
              <ol className="flex flex-col gap-4 border-s-2 border-line ps-4">
                <li className="flex flex-col gap-0.5">
                  <span className="font-semibold text-ink">{t("auditCurrent")}: {t(`status.${d.status}`)}</span>
                </li>
                {d.issuedAt ? (
                  <li className="flex flex-col gap-0.5">
                    <span className="font-semibold text-ink">{t("auditIssued")}</span>
                    <bdi className="font-mono text-[13px] text-ink-muted">{day(d.issuedAt)}</bdi>
                  </li>
                ) : null}
                {d.withdrawnAt ? (
                  <li className="flex flex-col gap-0.5">
                    <span className="font-semibold text-ink">{t("auditWithdrawn")}</span>
                    <bdi className="font-mono text-[13px] text-ink-muted">{day(d.withdrawnAt)}</bdi>
                    {d.withdrawalReason ? <span className="text-sm text-ink-muted">{d.withdrawalReason}</span> : null}
                  </li>
                ) : null}
                {entries.map((e) => (
                  <li key={e.id} className="flex flex-col gap-0.5">
                    <span className="font-semibold text-ink">{t.has(`auditAction.${e.action}`) ? t(`auditAction.${e.action}`) : e.action}</span>
                    <bdi className="font-mono text-[13px] text-ink-muted">{day(e.at)}</bdi>
                    <span className="text-sm text-ink-muted">{e.actorName ?? t("auditSystem")}</span>
                    {Object.keys(e.changes ?? {}).length ? (
                      <span className="text-[13px] text-ink-muted" dir="ltr">{Object.keys(e.changes).join(", ")}</span>
                    ) : null}
                  </li>
                ))}
              </ol>
              {canAudit && trail?.success ? null : <p className="mt-3 text-[13px] text-ink-muted">{t("auditNote")}</p>}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
