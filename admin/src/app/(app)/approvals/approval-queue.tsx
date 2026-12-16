"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";

import { Alert, Button, Card, Field } from "@/components/ui";
import { api, type ApiResult } from "@/lib/api";

export type QueueKind = "docs" | "pay";
export type QueueItem = { id: string; label: string; href?: string; cells: ReactNode[] };
type Preview = {
  approvedCount?: number; confirmedCount?: number; skippedCount: number; templates?: string[]; totalAmount?: number; amountDiffersCount?: number;
  items: { certificateId?: string; enrollmentId?: string; outcome: string }[];
};

// The two decisions the CEO makes in bulk: approving documents and confirming InstaPay transfers. Both go
// select → backend preview (what will pass, what is skipped and why) → one 2FA code. Each row can also be sent
// back with a reason.
const ENDPOINTS = {
  docs: { preview: "certificates/bulk-approve/preview", run: "certificates/bulk-approve", ids: "certificateIds", back: (id: string) => `certificates/${id}/return` },
  pay: { preview: "enrollments/payments/bulk-confirm/preview", run: "enrollments/payments/bulk-confirm", ids: "enrollmentIds", back: (id: string) => `enrollments/${id}/payment/reject` },
} as const;

export function ApprovalQueue({ kind, title, headers, rows, foot }: { kind: QueueKind; title: string; headers: string[]; rows: QueueItem[]; foot?: ReactNode }) {
  const t = useTranslations("approvals");
  const action = useTranslations("certificate.action");
  const common = useTranslations("common");
  const router = useRouter();
  const e = ENDPOINTS[kind];
  const [selected, setSelected] = useState<string[]>([]);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [returning, setReturning] = useState<QueueItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const failure = (r: ApiResult<unknown>) => Object.values(r.errors ?? {}).flat()[0] ?? r.message ?? common("error");
  const passing = preview ? (preview.approvedCount ?? preview.confirmedCount ?? 0) : 0;

  function toggle(id: string, on: boolean) {
    setSelected((s) => (on ? [...s, id] : s.filter((x) => x !== id)));
    setPreview(null);
  }

  async function review() {
    setBusy(true);
    setError(null);
    setDone(null);
    setReturning(null);
    const result = await api.post<Preview>(e.preview, { [e.ids]: selected });
    setBusy(false);
    if (result.data) setPreview(result.data);
    else setError(failure(result));
  }

  async function run(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get("code"));
    setBusy(true);
    setError(null);
    const result = await api.post<Preview>(e.run, { [e.ids]: selected, twoFactorCode: code });
    setBusy(false);
    if (!result.data) return setError(failure(result));
    setDone(t(`${kind}.done`, { passed: result.data.approvedCount ?? result.data.confirmedCount ?? 0, skipped: result.data.skippedCount }));
    setSelected([]);
    setPreview(null);
    router.refresh();
  }

  async function sendBack(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!returning) return;
    const reason = String(new FormData(event.currentTarget).get("reason"));
    setBusy(true);
    setError(null);
    const result = await api.post(e.back(returning.id), { reason });
    setBusy(false);
    if (!result.success) return setError(failure(result));
    setDone(t(`${kind}.sentBack`, { name: returning.label }));
    setSelected((s) => s.filter((x) => x !== returning.id));
    setReturning(null);
    router.refresh();
  }

  if (rows.length === 0) return <Card>{done ? <Alert tone="success">{done}</Alert> : <div className="empty">{t(`${kind}.empty`)}</div>}</Card>;
  const skipped = preview?.items.filter((x) => x.outcome === "Skipped").map((x) => rows.find((r) => r.id === (x.certificateId ?? x.enrollmentId))) ?? [];

  return (
    <section className="ai-table" aria-label={title}>
      <div className="ai-table-bar">
        <h3 className="ai-table-title">{title}<span className="ai-table-n ai-mono">{rows.length}</span></h3>
        {!returning && !preview ? (
          <Button size="md" onClick={review} disabled={busy || selected.length === 0}>{t(`${kind}.runSelected`, { count: selected.length })}</Button>
        ) : null}
      </div>
      <div className="ai-table-scroll">
        <table>
          <thead>
            <tr>
              <th className="ai-th-icon">
                <input
                  type="checkbox"
                  className="ai-check"
                  aria-label={t("selectAll")}
                  checked={selected.length === rows.length}
                  onChange={(ev) => { setSelected(ev.target.checked ? rows.map((r) => r.id) : []); setPreview(null); }}
                />
              </th>
              {headers.map((h) => <th key={h} scope="col">{h}</th>)}
              <th><span className="sr-only">{t("actions")}</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className={selected.includes(r.id) ? "ai-tr-sel" : undefined}>
                <td className="ai-td-icon">
                  <input type="checkbox" className="ai-check" aria-label={t("select", { name: r.label })} checked={selected.includes(r.id)} onChange={(ev) => toggle(r.id, ev.target.checked)} />
                </td>
                {r.cells.map((c, i) => <td key={i}>{c}</td>)}
                <td className="ai-td-act">
                  <Button size="sm" variant="ghost" onClick={() => { setReturning(r); setPreview(null); setError(null); }} style={{ color: "var(--status-revoked)" }}>
                    {t(`${kind}.back`)}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {foot}

      {done || error || returning || preview ? (
        <div className="stack" style={{ padding: 16, borderTop: "1px solid var(--line)" }}>
          {done ? <Alert tone="success">{done}</Alert> : null}
          {error ? <Alert>{error}</Alert> : null}
          {returning ? (
            <form onSubmit={sendBack} className="ai-card stack" style={{ maxWidth: 560, justifySelf: "end", width: "100%" }}>
              <h2 className="card-h" style={{ margin: 0 }}>{t(`${kind}.backTitle`, { name: returning.label })}</h2>
              <p className="muted small" style={{ margin: 0 }}>{t(`${kind}.backNote`)}</p>
              <Field name="reason" label={t("reason")} required maxLength={500} autoFocus />
              <div className="panel-actions" style={{ marginTop: 0 }}>
                <Button type="button" variant="outline" onClick={() => setReturning(null)}>{common("cancel")}</Button>
                <Button type="submit" variant="danger" disabled={busy}>{busy ? common("loading") : t(`${kind}.back`)}</Button>
              </div>
            </form>
          ) : preview ? (
            <form onSubmit={run} className="ai-card stack" style={{ maxWidth: 560, justifySelf: "end", width: "100%" }}>
              <h2 className="card-h" style={{ margin: 0 }}>{t("review")}</h2>
              <Alert tone="info">
                {kind === "docs"
                  ? t("docs.will", { count: passing, templates: (preview.templates ?? []).join("، ") })
                  : t("pay.will", { count: passing, total: (preview.totalAmount ?? 0).toLocaleString("en-US"), differs: preview.amountDiffersCount ?? 0 })}
              </Alert>
              {skipped.length ? (
                <div className="small">
                  <p style={{ margin: 0 }}>{t(`${kind}.skipped`, { count: skipped.length })}</p>
                  <ul className="mt-1 list-disc ps-5">
                    {skipped.map((r, i) => <li key={r?.id ?? i}>{r?.href ? <Link href={r.href} className="card-link">{r.label}</Link> : r?.label}</li>)}
                  </ul>
                </div>
              ) : null}
              {passing > 0 ? (
                <>
                  <Field name="code" label={action("code")} required inputMode="numeric" autoComplete="one-time-code" maxLength={8} />
                  <div className="panel-actions" style={{ marginTop: 0 }}>
                    <Button type="button" variant="outline" onClick={() => setPreview(null)}>{common("cancel")}</Button>
                    <Button type="submit" disabled={busy}>{busy ? common("loading") : t(`${kind}.run`, { count: passing })}</Button>
                  </div>
                </>
              ) : null}
            </form>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
