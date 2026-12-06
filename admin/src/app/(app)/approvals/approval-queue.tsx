"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";

import { useToast } from "@/components/ui/toast";
import { Alert, Button, Card, Field } from "@/components/ui";
import { api, type ApiResult } from "@/lib/api";
import { errorsFor, firstError, focusFirst } from "@/lib/form-errors";
import * as rules from "@/lib/rules";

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

export function ApprovalQueue({ kind, title, headers, rows }: { kind: QueueKind; title: string; headers: string[]; rows: QueueItem[] }) {
  const t = useTranslations("approvals");
  const action = useTranslations("certificate.action");
  const common = useTranslations("common");
  const v = useTranslations("validation");
  const toast = useToast();
  const router = useRouter();
  const e = ENDPOINTS[kind];
  const [selected, setSelected] = useState<string[]>([]);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [returning, setReturning] = useState<QueueItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | undefined>(undefined);
  const [reasonError, setReasonError] = useState<string | undefined>(undefined);
  const [done, setDone] = useState<string | null>(null);
  // RejectPaymentDtoValidator, shared by both queues: a reason is required and up to 500 characters.
  const firstReason = (reason: string) => rules.first(rules.required(reason), rules.maxLength(reason, 500));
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
    else {
      setError(failure(result));
      toast(firstError(result, t("reviewFailed")), "error");
    }
  }

  async function run(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get("code") ?? "");
    // Both bulk endpoints want a six-digit code and nothing else (BulkApproveDtoValidator,
    // BulkConfirmPaymentsDtoValidator), so the form asks for that shape before the request goes out.
    const refused = rules.twoFactorCode(code);
    if (refused) {
      const message = v(refused.key, refused.values);
      setCodeError(message);
      focusFirst({ code: message });
      toast(v("checkFields"), "error");
      return;
    }
    setCodeError(undefined);
    setBusy(true);
    setError(null);
    const result = await api.post<Preview>(e.run, { [e.ids]: selected, twoFactorCode: code });
    setBusy(false);
    if (!result.data) {
      const mapped = errorsFor(result, ["twoFactorCode"]);
      if (mapped.twoFactorCode) {
        setCodeError(mapped.twoFactorCode);
        focusFirst({ code: mapped.twoFactorCode });
        toast(v("checkFields"), "error");
        return;
      }
      setError(failure(result));
      toast(firstError(result, common("error")), "error");
      return;
    }
    const summary = t(`${kind}.done`, { passed: result.data.approvedCount ?? result.data.confirmedCount ?? 0, skipped: result.data.skippedCount });
    setDone(summary);
    toast(summary);
    setSelected([]);
    setPreview(null);
    router.refresh();
  }

  async function sendBack(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!returning) return;
    const reason = String(new FormData(event.currentTarget).get("reason") ?? "");
    // RejectPaymentDtoValidator: the reason is required and up to 500 characters.
    const refused = firstReason(reason);
    if (refused) {
      const message = v(refused.key, refused.values);
      setReasonError(message);
      focusFirst({ reason: message });
      toast(v("checkFields"), "error");
      return;
    }
    setReasonError(undefined);
    setBusy(true);
    setError(null);
    const result = await api.post(e.back(returning.id), { reason });
    setBusy(false);
    if (!result.success) {
      const mapped = errorsFor(result, ["reason"]);
      if (mapped.reason) {
        setReasonError(mapped.reason);
        focusFirst(mapped);
        toast(v("checkFields"), "error");
        return;
      }
      setError(failure(result));
      toast(firstError(result, common("error")), "error");
      return;
    }
    const summary = t(`${kind}.sentBack`, { name: returning.label });
    setDone(summary);
    toast(summary);
    setSelected((s) => s.filter((x) => x !== returning.id));
    setReturning(null);
    router.refresh();
  }

  if (rows.length === 0) return <Card>{done ? <Alert tone="success">{done}</Alert> : <p className="text-ink-muted">{t(`${kind}.empty`)}</p>}</Card>;
  const skipped = preview?.items.filter((x) => x.outcome === "Skipped").map((x) => rows.find((r) => r.id === (x.certificateId ?? x.enrollmentId))) ?? [];

  return (
    <Card title={title}>
      <div className="flex flex-col gap-4">
        {done ? <Alert tone="success">{done}</Alert> : null}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-ink-muted">
              <tr>
                <th className="w-8 px-2 py-2">
                  <input
                    type="checkbox"
                    aria-label={t("selectAll")}
                    checked={selected.length === rows.length}
                    onChange={(ev) => { setSelected(ev.target.checked ? rows.map((r) => r.id) : []); setPreview(null); }}
                  />
                </th>
                {headers.map((h) => <th key={h} className="whitespace-nowrap px-2 py-2 text-start font-semibold">{h}</th>)}
                <th className="px-2 py-2"><span className="sr-only">{t("actions")}</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-line align-top">
                  <td className="px-2 py-2">
                    <input type="checkbox" aria-label={t("select", { name: r.label })} checked={selected.includes(r.id)} onChange={(ev) => toggle(r.id, ev.target.checked)} />
                  </td>
                  {r.cells.map((c, i) => <td key={i} className="px-2 py-2">{c}</td>)}
                  <td className="px-2 py-2 text-end">
                    <button type="button" onClick={() => { setReturning(r); setPreview(null); setError(null); }} className="whitespace-nowrap text-sm font-semibold text-revoked hover:underline">
                      {t(`${kind}.back`)}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {error ? <Alert>{error}</Alert> : null}
        {returning ? (
          <form onSubmit={sendBack} className="flex w-full max-w-xl flex-col gap-3 self-end rounded-lg border border-line p-5">
            <h2 className="text-lg font-bold text-heading">{t(`${kind}.backTitle`, { name: returning.label })}</h2>
            <p className="text-sm text-ink-muted">{t(`${kind}.backNote`)}</p>
            <Field name="reason" label={t("reason")} required autoFocus
              hint={t("reasonHint")} error={reasonError} />
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setReturning(null)}>{common("cancel")}</Button>
              <Button type="submit" variant="danger" disabled={busy}>{busy ? common("loading") : t(`${kind}.back`)}</Button>
            </div>
          </form>
        ) : preview ? (
          <form onSubmit={run} className="flex w-full max-w-xl flex-col gap-3 self-end rounded-lg border border-line p-5">
            <h2 className="text-lg font-bold text-heading">{t("review")}</h2>
            <Alert tone="info">
              {kind === "docs"
                ? t("docs.will", { count: passing, templates: (preview.templates ?? []).join("، ") })
                : t("pay.will", { count: passing, total: (preview.totalAmount ?? 0).toLocaleString("en-US"), differs: preview.amountDiffersCount ?? 0 })}
            </Alert>
            {skipped.length ? (
              <div className="text-sm text-ink">
                <p>{t(`${kind}.skipped`, { count: skipped.length })}</p>
                <ul className="mt-1 list-disc ps-5">
                  {skipped.map((r, i) => <li key={r?.id ?? i}>{r?.href ? <Link href={r.href} className="text-accent-ink hover:underline">{r.label}</Link> : r?.label}</li>)}
                </ul>
              </div>
            ) : null}
            {passing > 0 ? (
              <>
                <Field name="code" label={action("code")} required inputMode="numeric" autoComplete="one-time-code"
                  hint={t("codeHint")} error={codeError} />
                <div className="flex justify-end gap-3">
                  <Button type="button" variant="outline" onClick={() => setPreview(null)}>{common("cancel")}</Button>
                  <Button type="submit" disabled={busy}>{busy ? common("loading") : t(`${kind}.run`, { count: passing })}</Button>
                </div>
              </>
            ) : null}
          </form>
        ) : (
          <div className="flex justify-end">
            <Button onClick={review} disabled={busy || selected.length === 0}>{t(`${kind}.runSelected`, { count: selected.length })}</Button>
          </div>
        )}
      </div>
    </Card>
  );
}
