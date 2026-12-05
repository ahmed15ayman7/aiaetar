"use client";

import { HttpTransportType, HubConnectionBuilder, LogLevel } from "@microsoft/signalr";
import { Download, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";

import { Alert, Button, Card, Field } from "@/components/ui";
import { api } from "@/lib/api";

export type CohortOption = { id: string; code: string; programTitle: string };
export type TemplateOption = { code: string; typeCode: string; name: string; fields: { key: string; label: string }[] };

type Progress = { id: string; status: string; totalRows: number; processedRows: number; succeededRows: number; failedRows: number };
type Row = { rowNumber: number; fullName?: string | null; idNumberMasked?: string | null; status: string; problems: string[] };
type Job = Progress & { issuableRows: number; invalidRows: number; rows: Row[] };

const BASE = "certificates/bulk-issues";
const badge: Record<string, string> = {
  Ready: "bg-valid-bg text-valid",
  Succeeded: "bg-valid-bg text-valid",
  Warning: "bg-gold-pale text-accent-ink",
  Invalid: "bg-revoked-bg text-revoked",
  Failed: "bg-revoked-bg text-revoked",
};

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
    <div className="flex flex-col gap-6">
      <ol className="flex flex-wrap gap-2 text-sm" aria-label={t("steps")}>
        {[t("stepUpload"), t("stepCheck"), t("stepIssue")].map((label, i) => (
          <li
            key={label}
            aria-current={i === step ? "step" : undefined}
            className={`rounded-full px-3 py-1 ${i < step ? "bg-valid-bg text-valid" : i === step ? "bg-navy text-on-navy" : "bg-surface-sunken text-ink-muted"}`}
          >
            {i < step ? "✓ " : ""}
            {label}
          </li>
        ))}
      </ol>

      {error ? <Alert>{error}</Alert> : null}

      {!job ? (
        <Card title={t("uploadTitle")}>
          <form onSubmit={upload} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-ink">{t("cohort")}</span>
              <select name="cohortId" required className="h-11 rounded-md border border-line-strong bg-surface px-3 text-[15px] text-ink">
                {cohorts.map((c) => (
                  <option key={c.id} value={c.id}>{`${c.programTitle} · ${c.code}`}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-ink">{t("template")}</span>
              <select
                name="templateCode"
                required
                value={templateCode}
                onChange={(e) => setTemplateCode(e.target.value)}
                className="h-11 rounded-md border border-line-strong bg-surface px-3 text-[15px] text-ink"
              >
                {templates.map((x) => (
                  <option key={x.typeCode} value={x.typeCode}>{x.name}</option>
                ))}
              </select>
            </label>
            {template?.fields.map((f) => <Field key={f.key} name={`Fields[${f.key}]`} label={f.label} required maxLength={500} />)}
            <label className="flex flex-col items-center gap-2 rounded-lg border-2 border-dashed border-line-strong bg-surface-sunken p-8 text-center">
              <Upload aria-hidden className="text-accent-ink" />
              <span className="font-semibold text-ink">{t("chooseFile")}</span>
              <span className="text-[13px] text-ink-muted">{t("columns")}</span>
              <input type="file" name="file" required accept=".xlsx" className="text-sm" />
            </label>
            <div className="flex flex-wrap justify-end gap-3">
              <a href={`/api/backend/${BASE}/template`} download className="inline-flex h-11 items-center gap-2 rounded-lg border border-line-strong px-5 text-sm font-semibold text-ink hover:bg-surface-sunken">
                <Download size={16} aria-hidden />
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
          <div className="flex flex-col gap-4">
            {running ? (
              <div className="flex flex-col gap-2" role="status">
                <div className="h-3 overflow-hidden rounded-full bg-surface-sunken" aria-hidden>
                  <div className="h-full bg-gold transition-all" style={{ width: `${percent}%` }} />
                </div>
                <p className="text-sm text-ink-muted">{t("issuing", { done: live?.processedRows ?? 0, total: job.issuableRows })}</p>
              </div>
            ) : job.status === "Completed" ? (
              <Alert tone="success">{t("done", { issued: job.succeededRows, failed: job.failedRows })}</Alert>
            ) : (
              <p className={`rounded-md px-3 py-2 text-sm ${job.issuableRows > 0 ? "bg-gold-pale text-accent-ink" : "bg-revoked-bg text-revoked"}`}>
                {t("summary", { ready: job.issuableRows, invalid: job.invalidRows })}
              </p>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-start text-ink-muted">
                  <tr>
                    <th className="px-2 py-2 text-start font-semibold">{t("row")}</th>
                    <th className="px-2 py-2 text-start font-semibold">{t("name")}</th>
                    <th className="px-2 py-2 text-start font-semibold">{t("idNumber")}</th>
                    <th className="px-2 py-2 text-start font-semibold">{t("check")}</th>
                  </tr>
                </thead>
                <tbody>
                  {job.rows.map((r) => (
                    <tr key={r.rowNumber} className="border-t border-line align-top">
                      <td className="px-2 py-2 font-mono">{r.rowNumber}</td>
                      <td className="px-2 py-2">{r.fullName ?? "—"}</td>
                      <td className="px-2 py-2 font-mono" dir="ltr">{r.idNumberMasked ?? "—"}</td>
                      <td className="px-2 py-2">
                        <span className={`rounded-full px-2 py-0.5 text-[13px] font-semibold ${badge[r.status] ?? ""}`}>{t(`status.${r.status}`)}</span>
                        {r.problems.length > 0 ? (
                          <ul className="mt-1 text-[13px] text-ink-muted">
                            {r.problems.map((p) => <li key={p}>{p}</li>)}
                          </ul>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {job.status === "Validated" ? (
              <>
                {job.issuableRows > 0 ? (
                  <label className="flex items-start gap-2 text-sm text-ink">
                    <input type="checkbox" checked={eligible} onChange={(e) => setEligible(e.target.checked)} className="mt-1" />
                    {t("eligibility")}
                  </label>
                ) : null}
                <div className="flex flex-wrap justify-end gap-3">
                  <Button variant="outline" onClick={reset}>{t("another")}</Button>
                  {job.issuableRows > 0 ? (
                    <Button onClick={confirm} disabled={busy || !eligible}>{t("issue", { count: job.issuableRows })}</Button>
                  ) : null}
                </div>
              </>
            ) : job.status === "Completed" ? (
              <div className="flex flex-wrap justify-end gap-3">
                {job.failedRows + job.invalidRows > 0 ? (
                  <a href={`/api/backend/${BASE}/${job.id}/errors`} className="inline-flex h-11 items-center gap-2 rounded-lg border border-line-strong px-5 text-sm font-semibold text-ink hover:bg-surface-sunken">
                    <Download size={16} aria-hidden />
                    {t("errorReport")}
                  </a>
                ) : null}
                <Button variant="outline" onClick={reset}>{t("another")}</Button>
                <Link href="/certificates" className="inline-flex h-11 items-center rounded-lg bg-navy px-5 text-sm font-semibold text-on-navy hover:bg-navy-light">
                  {t("toCertificates")}
                </Link>
              </div>
            ) : null}
          </div>
        </Card>
      )}
    </div>
  );
}
