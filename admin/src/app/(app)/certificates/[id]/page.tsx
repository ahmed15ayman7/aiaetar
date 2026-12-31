import { QrCode } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { QrCode as DesignQr } from "@/components/qr-code";
import { Alert, Card, PageHead, StatusBadge, buttonClass } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { sourceFields } from "../../documents/document-kinds";
import { SourceFile } from "../../documents/[id]/source-file";
import { CertificateActions } from "./certificate-actions";
import { RetryPdf } from "./retry-pdf";
import { DeleteButton } from "@/components/delete-button";
import { PromoteButton } from "@/components/promote-button";
import { inTestEnvironment } from "@/lib/server/environment";

type Version = {
  number: number; state: string; holderName: string; holderNameAr?: string | null; programTitle?: string | null; hours?: number | null;
  sourceFileId?: string | null; sourceFileArId?: string | null; hasPdfEn?: boolean;
  pdfStatus: string; pdfSha256?: string | null; correctionReason?: string | null; returnReason?: string | null; preparedAt: string; decidedAt?: string | null;
};
type Certificate = {
  id: string; serial?: string | null; verifyCode?: string | null; verifyUrl?: string | null; templateCode: string; templateName: string;
  status: string; currentVersion: number; issuedAt?: string | null; expiresAt?: string | null; suspendedAt?: string | null; revokedAt?: string | null;
  versions: Version[]; events: { type: string; versionNumber?: number | null; reason?: string | null; note?: string | null; at: string }[];
};

const day = (iso?: string | null) => iso?.slice(0, 10) ?? "—";
const TABS = ["preview", "versions", "history"] as const;

// One document (prototype "doc-…"): its preview, versions and history, and the actions its state and the reader allow.
export default async function CertificatePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const me = await currentUser();
  if (!me.permissions.includes("certificates.view")) notFound();
  const [{ id }, { tab: asked }] = await Promise.all([params, searchParams]);
  const result = await backendGet<Certificate>(`certificates/${id}`);
  const c = result.data;
  if (!c) notFound();

  const [t, doc, list, nav, correction, inTest] = await Promise.all([
    getTranslations("certificate"), getTranslations("document"), getTranslations("certificates"), getTranslations("nav"), getTranslations("correction"), inTestEnvironment(),
  ]);
  const tab = TABS.find((x) => x === asked) ?? "preview";
  // What the world sees: the approved current version, or the latest while nothing is approved yet.
  const shown = c.versions.find((v) => v.number === c.currentVersion && v.state === "Approved") ?? c.versions[c.versions.length - 1];
  const pending = c.versions.find((v) => v.state === "PendingApproval");
  const correcting = pending && pending.number > 1;
  const lastReturned = [...c.versions].reverse().find((v) => v.returnReason);
  const can = (p: string) => me.permissions.includes(p);
  // The files the approver is asked to approve, or the ones the draft still waits for.
  const editable = can("certificates.draft") && ["Draft", "Returned"].includes(c.status);
  const waiting = pending ?? (["Draft", "Returned"].includes(c.status) ? c.versions[c.versions.length - 1] : undefined);
  const waitingFiles = waiting ? [...sourceFields].reverse().filter((field) => editable || waiting[field]) : [];

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title={`${c.templateName} · ${shown.holderName}`}
        crumbs={[[nav("certificates"), "/certificates"], [c.serial ?? "—"]]}
        actions={
          <>
            {can("certificates.draft") && inTest ? <PromoteButton kind="certificates" id={c.id} /> : null}
            {can("certificates.draft") && c.status === "Issued" && !pending ? (
              <Link href={`/certificates/${c.id}/correct`} className={buttonClass("outline")}>{correction("open", { version: c.currentVersion + 1 })}</Link>
            ) : null}
            {/* A revoked certificate can leave the registers too, for whoever may revoke; its QR still says revoked. */}
            {can("certificates.draft") && (!["Issued", "Suspended", "Revoked"].includes(c.status) || (c.status === "Revoked" && can("certificates.revoke"))) ? <DeleteButton path={`certificates/${c.id}`} back="/certificates" /> : null}
            <CertificateActions
              id={c.id}
              status={c.status}
              pendingVersion={pending?.number ?? null}
              can={{ draft: can("certificates.draft"), approve: can("certificates.approve"), revoke: can("certificates.revoke") }}
            />
          </>
        }
      />

      {correcting ? <Alert tone="warning">{t("correctionPending", { version: pending.number, current: c.currentVersion })}</Alert> : null}
      {c.status === "PendingApproval" && !can("certificates.approve") ? <Alert tone="info">{t("awaiting")}</Alert> : null}
      {c.status === "Returned" ? <Alert>{t("returned", { reason: lastReturned?.returnReason ?? "—" })}</Alert> : null}
      {c.status === "Suspended" ? <Alert tone="warning">{t("suspendedSince", { date: day(c.suspendedAt) })}</Alert> : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-4">
          <nav aria-label={t("view")} className="flex gap-2 text-sm">
            {TABS.map((x) => (
              <Link
                key={x}
                href={x === "preview" ? `/certificates/${c.id}` : `/certificates/${c.id}?tab=${x}`}
                aria-current={tab === x ? "page" : undefined}
                className={`rounded-full px-3 py-1 ${tab === x ? "bg-navy text-on-navy" : "bg-surface-sunken text-ink hover:bg-line"}`}
              >
                {t(x)}
              </Link>
            ))}
          </nav>

          {waiting && waitingFiles.length ? (
            <Card title={t("readyFiles")}>
              <div className="grid gap-5 sm:grid-cols-2">
                {waitingFiles.map((field) => (
                  <div key={field} className="flex flex-col gap-2">
                    <span className="text-sm font-semibold text-ink">{doc(field)}</span>
                    {waiting[field] ? <a href={`/api/backend/files/${waiting[field]}`} target="_blank" rel="noreferrer" className="text-sm text-accent-ink hover:underline">{doc("openFile")}</a> : null}
                    {editable ? <SourceFile path={`certificates/${c.id}/files`} store="certificates/files" field={field} /> : null}
                  </div>
                ))}
              </div>
              {editable ? <p className="mt-3 text-[13px] text-ink-muted">{t("readyFilesHint")}</p> : null}
            </Card>
          ) : null}

          {tab === "preview" ? (
            <Card>
              {shown.pdfStatus === "Rendered" ? (
                <div className="flex flex-col gap-3">
                  <iframe title={c.serial ?? c.templateName} src={`/api/backend/certificates/${c.id}/pdf`} className="aspect-[297/210] w-full rounded-md border border-line" />
                  <div className="flex flex-wrap justify-end gap-3">
                    <a href={`/api/backend/certificates/${c.id}/pdf`} target="_blank" rel="noreferrer" className={buttonClass("outline")}>{t("fullScreen")}</a>
                    <a href={`/api/backend/certificates/${c.id}/pdf`} download className={buttonClass("outline")}>{t("pdf")}</a>
                    {shown.hasPdfEn ? <a href={`/api/backend/certificates/${c.id}/pdf?lang=en`} target="_blank" rel="noreferrer" className={buttonClass("outline")}>{t("pdfEn")}</a> : null}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <p className="text-ink-muted">{t(shown.pdfStatus === "Failed" ? "pdfFailed" : shown.pdfStatus === "Pending" ? "pdfPending" : "pdfNone")}</p>
                  {shown.pdfStatus === "Failed" && can("certificates.approve") ? <RetryPdf id={c.id} /> : null}
                </div>
              )}
            </Card>
          ) : tab === "versions" ? (
            <Card title={t("versions")}>
              <ul className="flex flex-col divide-y divide-line">
                {[...c.versions].reverse().map((v) => (
                  <li key={v.number} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div className="flex flex-col gap-1">
                      <span className="flex items-center gap-2">
                        <b className="font-mono">v{v.number}</b>
                        <StatusBadge status={v.state} label={v.number === c.currentVersion && v.state === "Approved" ? t("current") : list(`status.${v.state}`)} />
                      </span>
                      <span className="text-[13px] text-ink-muted">
                        <bdi className="font-mono">{day(v.decidedAt ?? v.preparedAt)}</bdi>
                        {v.correctionReason ? ` · ${v.correctionReason}` : ""}
                      </span>
                    </div>
                    {v.pdfSha256 ? <span className="font-mono text-[13px] text-ink-muted" dir="ltr">SHA-256 {v.pdfSha256.slice(0, 4)}…{v.pdfSha256.slice(-4)}</span> : null}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[13px] text-ink-muted">{t("versionsNote")}</p>
            </Card>
          ) : (
            <Card title={t("history")}>
              <ol className="flex flex-col gap-4 border-s-2 border-line ps-4">
                {[...c.events].reverse().map((e, i) => (
                  <li key={i} className="flex flex-col gap-0.5">
                    <span className="font-semibold text-ink">
                      {t(`event.${e.type}`)}
                      {e.versionNumber ? <span className="font-mono text-ink-muted"> · v{e.versionNumber}</span> : null}
                    </span>
                    <bdi className="font-mono text-[13px] text-ink-muted">{e.at.slice(0, 16).replace("T", " ")}</bdi>
                    {e.reason || e.note ? (
                      <span className="text-sm text-ink-muted">
                        {[e.reason && t.has(`reason.${e.reason}`) ? t(`reason.${e.reason}`) : e.reason, e.note].filter(Boolean).join(" · ")}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ol>
            </Card>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <Card title={t("details")} extra={<StatusBadge status={c.status} label={list(`status.${c.status}`)} />}>
            <dl className="kv">
              {([
                [list("serial"), c.serial ?? "—", true],
                [t("template"), `${c.templateCode} · ${c.templateName}`],
                [t("version"), `v${c.currentVersion}`, true],
                [t("verifyCode"), c.verifyCode ?? "—", true],
                [list("holder"), shown.holderNameAr ? `${shown.holderNameAr} · ${shown.holderName}` : shown.holderName],
                shown.programTitle ? [t("program"), shown.programTitle] : null,
                shown.hours ? [t("hours"), String(shown.hours), true] : null,
                [list("issuedAt"), day(c.issuedAt), true],
                [t("validity"), c.expiresAt ? day(c.expiresAt) : t("permanent"), Boolean(c.expiresAt)],
                c.revokedAt ? [t("revokedOn"), day(c.revokedAt), true] : null,
                [t("issuer"), "AIAETAR"],
              ] as ([string, string, boolean?] | null)[])
                .filter((x): x is [string, string, boolean?] => x !== null)
                .map(([k, v, mono]) => (
                  <div key={k} className="contents">
                    <dt>{k}</dt>
                    <dd className={mono ? "ai-mono" : ""}>{v}</dd>
                  </div>
                ))}
            </dl>
          </Card>

          {c.verifyUrl ? (
            <Card title={t("verifyTitle")}>
              <div className="flex flex-col items-center gap-3">
                <DesignQr value={c.verifyUrl} logoSrc="/seal.png" caption={c.verifyCode ?? c.serial} label={t("verifyTitle")} className="w-[180px]" />
                {/* The code and the serial in full, to copy onto artwork; the QR itself downloads beside them. */}
                <div className="grid w-full gap-2 text-[13px]">
                  <div className="flex items-center justify-between gap-2 rounded-md bg-surface-sunken px-3 py-2">
                    <span className="text-ink-muted">{t("verifyCode")}</span>
                    <code className="font-mono" dir="ltr">{c.verifyCode ?? "—"}</code>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-md bg-surface-sunken px-3 py-2">
                    <span className="text-ink-muted">{t("certificateNo")}</span>
                    <code className="font-mono" dir="ltr">{c.serial ?? "—"}</code>
                  </div>
                </div>
                {c.verifyCode ? (
                  <div className="flex w-full flex-col gap-2">
                    <p className="text-[13px] text-ink-muted">{t("qrDownload")}</p>
                    <div className="flex gap-2">
                      <a href={`/api/backend/certificates/${c.id}/qr?format=svg`} className={buttonClass("outline")}>{t("qrSvg")}</a>
                      <a href={`/api/backend/certificates/${c.id}/qr?format=png`} className={buttonClass("outline")}>{t("qrPng")}</a>
                    </div>
                  </div>
                ) : null}
                <code className="w-full break-all rounded-md bg-surface-sunken px-3 py-2 text-[13px]" dir="ltr">{c.verifyUrl}</code>
                {c.serial ? (
                  <a href={c.verifyUrl} target="_blank" rel="noreferrer" className={buttonClass("navy")}>
                    <QrCode size={16} aria-hidden />
                    {t("openVerify")}
                  </a>
                ) : <p className="text-[13px] text-ink-muted">{t("qrDraft")}</p>}
              </div>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
