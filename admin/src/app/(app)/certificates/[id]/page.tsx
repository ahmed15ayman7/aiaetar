import { Award, Ban, Download, FileText, QrCode, RefreshCw, Undo2 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import QRCode from "qrcode";

import { Alert, Card, PageHead, StatusBadge, buttonClass } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { CertificateActions } from "./certificate-actions";
import { RetryPdf } from "./retry-pdf";

type Version = {
  number: number; state: string; holderName: string; holderNameAr?: string | null; programTitle?: string | null; hours?: number | null;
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

  const [t, list, nav, correction] = await Promise.all([
    getTranslations("certificate"), getTranslations("certificates"), getTranslations("nav"), getTranslations("correction"),
  ]);
  const tab = TABS.find((x) => x === asked) ?? "preview";
  // What the world sees: the approved current version, or the latest while nothing is approved yet.
  const shown = c.versions.find((v) => v.number === c.currentVersion && v.state === "Approved") ?? c.versions[c.versions.length - 1];
  const pending = c.versions.find((v) => v.state === "PendingApproval");
  const correcting = pending && pending.number > 1;
  const lastReturned = [...c.versions].reverse().find((v) => v.returnReason);
  const qr = c.verifyUrl ? await QRCode.toDataURL(c.verifyUrl, { margin: 1, width: 180, color: { dark: "#0c2c59" } }) : null;
  const can = (p: string) => me.permissions.includes(p);

  // The prototype's timeline marks (ds "Timeline"): issue gold, revoke red, a correction as a replacement, the rest neutral.
  const mark = (type: string) =>
    ({ Approved: ["issue", Award], Revoked: ["revoke", Ban], Suspended: ["revoke", Ban], CorrectionDrafted: ["replace", RefreshCw], Returned: ["revoke", Undo2] } as const)[type] ?? (["edit", FileText] as const);

  return (
    <>
      <PageHead
        title={`${c.templateName} · ${shown.holderName}`}
        sub={<bdi className="ai-mono">{c.serial ?? "—"}</bdi>}
        crumbs={[[nav("home"), "/"], [nav("certificates"), "/certificates"], [c.serial ?? shown.holderName]]}
      >
        {can("certificates.draft") && c.status === "Issued" && !pending ? (
          <Link href={`/certificates/${c.id}/correct`} className={buttonClass("outline")}>{correction("open", { version: c.currentVersion + 1 })}</Link>
        ) : null}
        <CertificateActions
          id={c.id}
          status={c.status}
          pendingVersion={pending?.number ?? null}
          can={{ draft: can("certificates.draft"), approve: can("certificates.approve"), revoke: can("certificates.revoke") }}
        />
      </PageHead>

      {correcting ? <Alert tone="warning">{t("correctionPending", { version: pending.number, current: c.currentVersion })}</Alert> : null}
      {c.status === "PendingApproval" && !can("certificates.approve") ? <Alert tone="info">{t("awaiting")}</Alert> : null}
      {c.status === "Returned" ? <Alert>{t("returned", { reason: lastReturned?.returnReason ?? "—" })}</Alert> : null}
      {c.status === "Suspended" ? <Alert tone="warning">{t("suspendedSince", { date: day(c.suspendedAt) })}</Alert> : null}

      <div className="grid-2">
        <div className="stack">
          <nav aria-label={t("view")} className="tabs">
            {TABS.map((x) => (
              <Link key={x} href={x === "preview" ? `/certificates/${c.id}` : `/certificates/${c.id}?tab=${x}`} aria-current={tab === x ? "page" : undefined} className="tab">
                {t(x)}
              </Link>
            ))}
          </nav>

          {tab === "preview" ? (
            <Card>
              {shown.pdfStatus === "Rendered" ? (
                <>
                  <div className="stage-bar">
                    <span className="muted small">{t("preview")}</span>
                    <a href={`/api/backend/certificates/${c.id}/pdf`} download className={buttonClass("outline", "sm")}><Download className="ai-icon" aria-hidden />{t("pdf")}</a>
                  </div>
                  <div className="cert-stage">
                    <iframe title={c.serial ?? c.templateName} src={`/api/backend/certificates/${c.id}/pdf`} style={{ display: "block", width: "100%", aspectRatio: "297 / 210", border: 0 }} />
                  </div>
                </>
              ) : (
                <div className="stack">
                  <p className="muted" style={{ margin: 0 }}>{t(shown.pdfStatus === "Failed" ? "pdfFailed" : shown.pdfStatus === "Pending" ? "pdfPending" : "pdfNone")}</p>
                  {shown.pdfStatus === "Failed" && can("certificates.approve") ? <RetryPdf id={c.id} /> : null}
                </div>
              )}
            </Card>
          ) : tab === "versions" ? (
            <Card title={t("versions")}>
              <div>
                {[...c.versions].reverse().map((v) => (
                  <div key={v.number} className="list-row">
                    <div style={{ display: "grid", gap: 2 }}>
                      <span className="ai-row">
                        <b className="ai-mono">v{v.number}</b>
                        <StatusBadge status={v.state} label={v.number === c.currentVersion && v.state === "Approved" ? t("current") : list(`status.${v.state}`)} />
                      </span>
                      <span className="muted small">
                        <bdi className="ai-mono">{day(v.decidedAt ?? v.preparedAt)}</bdi>
                        {v.correctionReason ? ` · ${v.correctionReason}` : ""}
                      </span>
                    </div>
                    {v.pdfSha256 ? <span className="ai-mono muted small" dir="ltr">SHA-256 {v.pdfSha256.slice(0, 4)}…{v.pdfSha256.slice(-4)}</span> : null}
                  </div>
                ))}
              </div>
              <p className="muted small" style={{ margin: "12px 0 0" }}>{t("versionsNote")}</p>
            </Card>
          ) : (
            <Card title={t("history")}>
              <ol className="ai-timeline">
                {[...c.events].reverse().map((e, i) => {
                  const [kind, Icon] = mark(e.type);
                  return (
                    <li key={i} className={`ai-tl-item ai-tl-${kind}`}>
                      <span className="ai-tl-dot"><Icon className="ai-icon" aria-hidden /></span>
                      <div>
                        <div className="ai-tl-head">
                          <b>{t(`event.${e.type}`)}{e.versionNumber ? <span className="ai-mono muted"> · v{e.versionNumber}</span> : null}</b>
                          <time className="ai-mono">{e.at.slice(0, 16).replace("T", " ")}</time>
                        </div>
                        {e.reason || e.note ? (
                          <p className="ai-tl-note">{[e.reason && t.has(`reason.${e.reason}`) ? t(`reason.${e.reason}`) : e.reason, e.note].filter(Boolean).join(" · ")}</p>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </Card>
          )}
        </div>

        <div className="stack">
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
                  <div key={k} style={{ display: "contents" }}>
                    <dt>{k}</dt>
                    <dd className={mono ? "ai-mono" : undefined}>{v}</dd>
                  </div>
                ))}
            </dl>
          </Card>

          {c.verifyUrl && qr ? (
            <Card title={t("verifyTitle")}>
              <div className="stack" style={{ justifyItems: "center" }}>
                {/* eslint-disable-next-line @next/next/no-img-element -- a generated data URL, nothing to optimise */}
                <img src={qr} alt={c.verifyUrl} width={180} height={180} />
                <div className="copy-row" style={{ width: "100%" }}><code>{c.verifyUrl}</code></div>
                <a href={c.verifyUrl} target="_blank" rel="noreferrer" className={buttonClass("navy")}>
                  <QrCode className="ai-icon" aria-hidden />
                  {t("openVerify")}
                </a>
              </div>
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}
