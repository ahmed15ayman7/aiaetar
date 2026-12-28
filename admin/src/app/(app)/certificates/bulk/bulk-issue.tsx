"use client";

import { HttpTransportType, HubConnectionBuilder, LogLevel } from "@microsoft/signalr";
import { Download, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useEffect, useState } from "react";

import { FileInput } from "@/components/file-input";
import { useAction, useForm, type Values } from "@/components/form";
import { Alert, Button, Card, Field } from "@/components/ui";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api";
import { focusFirst } from "@/lib/form-errors";
import * as rules from "@/lib/rules";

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
  const v = useTranslations("validation");
  const toast = useToast();
  const [templateCode, setTemplateCode] = useState(templates[0]?.typeCode ?? "");
  const [job, setJob] = useState<Job | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [eligible, setEligible] = useState(false);
  // Set once the confirm has been accepted. The job is the server's own notion of running; this only stops the same
  // confirm being sent twice while the answer is in flight or if the server's job has not moved yet.
  const [issuing, setIssuing] = useState(false);
  const confirming = useAction();

  // The server's status is what says a job is running. Nothing local competes with it.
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

  // The file's own rules: every template field is required and capped at 500, the cohort and the template have to be
  // chosen. The API refuses the template fields as one dictionary, so that answer is reported in the footer rather
  // than pinned on a field that did not cause it.
  const form = useForm<Job>({
    fields: ["cohortId", "templateCode", "file"],
    check: (entered: Values) => {
      const found: Record<string, rules.RuleError> = {
        cohortId: rules.required(entered.cohortId),
        templateCode: rules.required(entered.templateCode),
      };
      for (const f of template?.fields ?? []) {
        const key = `Fields[${f.key}]`;
        found[key] = rules.first(rules.required(entered[key]), rules.maxLength(entered[key], 500));
      }
      return found;
    },
    success: t("checked"),
  });

  function reset() {
    setJob(null);
    setProgress(null);
    setEligible(false);
    setIssuing(false);
    confirming.reset();
    form.reset();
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

      {!job ? (
        <Card title={t("uploadTitle")}>
          <form
            onSubmit={form.handle(async (values, data) => {
              const file = data.get("file");
              // A file is not a text value, so it is the one field the shared checks cannot see: refused here, in the
              // same place and the same words as every other required field.
              if (!(file instanceof File) || file.size === 0) {
                const message = v("required");
                form.setErrors({ file: message });
                focusFirst({ file: message });
                toast(v("checkFields"), "error");
                return null;
              }
              return api.upload<Job>(BASE, data);
            }, (created) => { if (created) setJob(created); })}
            className="flex flex-col gap-4"
            noValidate
          >
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-ink">{t("cohort")}</span>
              <select
                name="cohortId"
                id="f-cohortId"
                defaultValue={cohorts[0]?.id ?? ""}
                onBlur={form.field("cohortId").onBlur}
                aria-invalid={form.errors.cohortId ? true : undefined}
                aria-describedby={form.errors.cohortId ? "f-cohortId-error" : "f-cohortId-hint"}
                className={`h-11 rounded-md border bg-surface px-3 text-[15px] text-ink ${form.errors.cohortId ? "border-revoked" : "border-line-strong"}`}
              >
                {cohorts.map((c) => (
                  <option key={c.id} value={c.id}>{`${c.programTitle} · ${c.code}`}</option>
                ))}
              </select>
              {form.errors.cohortId ? (
                <span id="f-cohortId-error" className="text-[13px] text-revoked">{form.errors.cohortId}</span>
              ) : (
                <span id="f-cohortId-hint" className="text-[13px] text-ink-muted">{t("cohortHint")}</span>
              )}
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-ink">{t("template")}</span>
              <select
                name="templateCode"
                id="f-templateCode"
                value={templateCode}
                onChange={(e) => setTemplateCode(e.target.value)}
                onBlur={form.field("templateCode").onBlur}
                aria-invalid={form.errors.templateCode ? true : undefined}
                aria-describedby={form.errors.templateCode ? "f-templateCode-error" : "f-templateCode-hint"}
                className={`h-11 rounded-md border bg-surface px-3 text-[15px] text-ink ${form.errors.templateCode ? "border-revoked" : "border-line-strong"}`}
              >
                {templates.map((x) => (
                  <option key={x.typeCode} value={x.typeCode}>{x.name}</option>
                ))}
              </select>
              {form.errors.templateCode ? (
                <span id="f-templateCode-error" className="text-[13px] text-revoked">{form.errors.templateCode}</span>
              ) : (
                <span id="f-templateCode-hint" className="text-[13px] text-ink-muted">{t("templateHint")}</span>
              )}
            </label>
            {template?.fields.map((f) => (
              <Field key={f.key} label={f.label} hint={t("fieldHint")} required maxLength={500} {...form.field(`Fields[${f.key}]`)} />
            ))}
            <label className="flex flex-col items-center gap-2 rounded-lg border-2 border-dashed border-line-strong bg-surface-sunken p-8 text-center">
              <Upload aria-hidden className="text-accent-ink" />
              <span className="font-semibold text-ink">{t("chooseFile")}</span>
              <FileInput
                id="f-file"
                name="file"
                accept=".xlsx"
                aria-invalid={form.errors.file ? true : undefined}
                aria-describedby={form.errors.file ? "f-file-error" : "f-file-hint"}
                className="text-sm"
              />
              {form.errors.file ? (
                <span id="f-file-error" className="text-[13px] text-revoked">{form.errors.file}</span>
              ) : (
                <span id="f-file-hint" className="text-[13px] text-ink-muted">{t("columns")}</span>
              )}
            </label>
            {form.failure ? <Alert>{form.failure}</Alert> : null}
            {Object.keys(form.errors).length ? (
              <p role="status" className="text-[13px] font-semibold text-revoked">{v("checkFields")}</p>
            ) : null}
            <div className="flex flex-wrap justify-end gap-3">
              <a href={`/api/backend/${BASE}/template`} download className="inline-flex h-11 items-center gap-2 rounded-lg border border-line-strong px-5 text-sm font-semibold text-ink hover:bg-surface-sunken">
                <Download size={16} aria-hidden />
                {t("downloadTemplate")}
              </a>
              <Button type="submit" disabled={form.busy || cohorts.length === 0 || templates.length === 0}>
                {form.busy ? common("loading") : t("checkFile")}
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

            {confirming.failure ? <Alert>{confirming.failure}</Alert> : null}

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
                  {job.issuableRows > 0 && !issuing ? (
                    <Button
                      disabled={confirming.busy || !eligible}
                      onClick={() => void confirming.run(
                        () => api.post<Job>(`${BASE}/${job.id}/confirm`, { eligibilityConfirmed: eligible }),
                        t("started"),
                        (next) => { setIssuing(true); setProgress(null); if (next) setJob(next); },
                      )}
                    >
                      {confirming.busy ? common("loading") : t("issue", { count: job.issuableRows })}
                    </Button>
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
