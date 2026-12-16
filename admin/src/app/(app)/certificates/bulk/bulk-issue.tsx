"use client";

import { HttpTransportType, HubConnectionBuilder, LogLevel } from "@microsoft/signalr";
import { Download, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";

import { Alert, Button, Card, Field, buttonClass } from "@/components/ui";
import { api } from "@/lib/api";

export type CohortOption = { id: string; code: string; programTitle: string };
export type TemplateOption = { code: string; typeCode: string; name: string; fields: { key: string; label: string }[] };

type Progress = { id: string; status: string; totalRows: number; processedRows: number; succeededRows: number; failedRows: number };
type Row = { rowNumber: number; fullName?: string | null; idNumberMasked?: string | null; status: string; problems: string[] };
type Job = Progress & { issuableRows: number; invalidRows: number; rows: Row[] };

const BASE = "certificates/bulk-issues";
const badge: Record<string, string> = { Ready: "valid", Succeeded: "valid", Warning: "superseded", Invalid: "revoked", Failed: "revoked" };

export function BulkIssue({ cohorts, templates }: { cohorts: CohortOption[]; templates: TemplateOption[] }) {
  const t = useTranslations("bulkIssue");
  const common = useTranslations("common");
  const [templateCode, setTemplateCode] = useState(templates[0]?.typeCode ?? "");
  const [job, setJob] = useState<Job | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [eligible, setEligible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const running = job !== null && (job.status === "Queued" || job.status === "Running");
  const template = templates.find((x) => x.typeCode === templateCode);

  // Live progress (scope: a SignalR progress bar), through the BFF like every other call. WebSockets can't pass the
  // BFF, so it uses Server-Sent Events or long polling; if the hub can't be reached it falls back to polling.
  useEffect(() => {
    if (!running || !job) return;
    const id = job.id;
    let stopped = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    const reload = async () => {
      const result = await api.get<Job>(`${BASE}/${id}`);
      if (!stopped && result.data) setJob(result.data);
    };
    const connection = new HubConnectionBuilder()
      .withUrl(`/api/backend/${BASE}/hub`, { transport: HttpTransportType.ServerSentEvents | HttpTransportType.LongPolling })
      .configureLogging(LogLevel.None)
      .build();
    connection.on("progress", (update: Progress) => {
      setProgress(update);
      if (update.status === "Completed") void reload();
    });
    connection
      .start()
      .then(() => connection.invoke("Watch", id))
      .then(reload) // catch up on anything that finished before we started watching
      .catch(() => { timer = setInterval(reload, 3000); });
    return () => {
      stopped = true;
      clearInterval(timer);
      void connection.stop();
    };
  }, [running, job?.id]); // eslint-disable-line react-hooks/exhaustive-deps -- reconnect per upload, not per update

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const result = await api.upload<Job>(BASE, new FormData(event.currentTarget));
    setBusy(false);
    if (result.data) setJob(result.data);
    else setError(Object.values(result.errors ?? {}).flat()[0] ?? result.message ?? common("error"));
  }

  async function confirm() {
    if (!job) return;
    setBusy(true);
    setError(null);
    const result = await api.post<Job>(`${BASE}/${job.id}/confirm`, { eligibilityConfirmed: eligible });
    setBusy(false);
    if (result.data) {
      setProgress(null);
      setJob(result.data);
    } else setError(result.message ?? common("error"));
  }

  function reset() {
    setJob(null);
    setProgress(null);
    setEligible(false);
    setError(null);
  }

  const step = !job ? 0 : job.status === "Validated" ? 1 : job.status === "Completed" ? 3 : 2;
  const live = progress ?? job;
  const percent = live && job && job.issuableRows > 0 ? Math.round((live.processedRows / job.issuableRows) * 100) : 0;

  return (
    <>
      <ol className="steps-mini" aria-label={t("steps")} style={{ margin: 0, padding: 0, listStyle: "none" }}>
        {[t("stepUpload"), t("stepCheck"), t("stepIssue")].map((label, i) => (
          <li key={label} aria-current={i === step ? "step" : undefined}>
            <span className={i < step ? "done" : i === step ? "on" : undefined}>{i < step ? "✓ " : ""}{label}</span>
          </li>
        ))}
      </ol>

      {error ? <Alert>{error}</Alert> : null}

      {!job ? (
        <Card title={t("uploadTitle")}>
          <form onSubmit={upload} className="stack">
            <label className="ai-field">
              <span className="ai-field-label">{t("cohort")}</span>
              <select name="cohortId" required className="ai-select">
                {cohorts.map((c) => (
                  <option key={c.id} value={c.id}>{`${c.programTitle} · ${c.code}`}</option>
                ))}
              </select>
            </label>
            <label className="ai-field">
              <span className="ai-field-label">{t("template")}</span>
              <select
                name="templateCode"
                required
                value={templateCode}
                onChange={(e) => setTemplateCode(e.target.value)}
                className="ai-select"
              >
                {templates.map((x) => (
                  <option key={x.typeCode} value={x.typeCode}>{x.name}</option>
                ))}
              </select>
            </label>
            {template?.fields.map((f) => <Field key={f.key} name={`Fields[${f.key}]`} label={f.label} required maxLength={500} />)}
            <label className="drop">
              <span className="ic"><Upload className="ai-icon" aria-hidden /></span>
              <b>{t("chooseFile")}</b>
              <span className="muted small">{t("columns")}</span>
              <input type="file" name="file" required accept=".xlsx" className="small" />
            </label>
            <div className="panel-actions" style={{ marginTop: 0 }}>
              <a href={`/api/backend/${BASE}/template`} download className={buttonClass("outline")}>
                <Download className="ai-icon" aria-hidden />
                {t("downloadTemplate")}
              </a>
              <Button type="submit" disabled={busy || cohorts.length === 0 || templates.length === 0}>
                {busy ? common("loading") : t("checkFile")}
              </Button>
            </div>
          </form>
        </Card>
      ) : (
        <Card title={t("rowsTitle")}>
          <div className="stack">
            {running ? (
              <div className="stack" style={{ gap: 8 }} role="status">
                <div className="meter gold" aria-hidden>
                  <i style={{ width: `${percent}%` }} />
                </div>
                <p className="muted small" style={{ margin: 0 }}>{t("issuing", { done: live?.processedRows ?? 0, total: job.issuableRows })}</p>
              </div>
            ) : job.status === "Completed" ? (
              <Alert tone="success">{t("done", { issued: job.succeededRows, failed: job.failedRows })}</Alert>
            ) : (
              <p className={`notice ${job.issuableRows > 0 ? "warn" : "bad"}`} style={{ margin: 0 }}>
                {t("summary", { ready: job.issuableRows, invalid: job.invalidRows })}
              </p>
            )}

            <div className="ai-table"><div className="ai-table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>{t("row")}</th>
                    <th>{t("name")}</th>
                    <th>{t("idNumber")}</th>
                    <th>{t("check")}</th>
                  </tr>
                </thead>
                <tbody>
                  {job.rows.map((r) => (
                    <tr key={r.rowNumber}>
                      <td className="ai-mono">{r.rowNumber}</td>
                      <td>{r.fullName ?? "—"}</td>
                      <td className="ai-mono" dir="ltr">{r.idNumberMasked ?? "—"}</td>
                      <td>
                        <span className={`ai-badge ai-badge-${badge[r.status] ?? "draft"}`}>{t(`status.${r.status}`)}</span>
                        {r.problems.length > 0 ? (
                          <ul className="muted small" style={{ margin: "4px 0 0", paddingInlineStart: 18 }}>
                            {r.problems.map((p) => <li key={p}>{p}</li>)}
                          </ul>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div></div>

            {job.status === "Validated" ? (
              <>
                {job.issuableRows > 0 ? (
                  <label className="ack">
                    <input type="checkbox" checked={eligible} onChange={(e) => setEligible(e.target.checked)} />
                    {t("eligibility")}
                  </label>
                ) : null}
                <div className="panel-actions" style={{ marginTop: 0 }}>
                  <Button variant="outline" onClick={reset}>{t("another")}</Button>
                  {job.issuableRows > 0 ? (
                    <Button onClick={confirm} disabled={busy || !eligible}>{t("issue", { count: job.issuableRows })}</Button>
                  ) : null}
                </div>
              </>
            ) : job.status === "Completed" ? (
              <div className="panel-actions" style={{ marginTop: 0 }}>
                {job.failedRows + job.invalidRows > 0 ? (
                  <a href={`/api/backend/${BASE}/${job.id}/errors`} className={buttonClass("outline")}>
                    <Download className="ai-icon" aria-hidden />
                    {t("errorReport")}
                  </a>
                ) : null}
                <Button variant="outline" onClick={reset}>{t("another")}</Button>
                <Link href="/certificates" className={buttonClass("navy")}>
                  {t("toCertificates")}
                </Link>
              </div>
            ) : null}
          </div>
        </Card>
      )}
    </>
  );
}
