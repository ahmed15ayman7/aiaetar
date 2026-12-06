"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

import { FormFooter, useAction, useForm, type Values } from "@/components/form";
import { Alert, Button, Card, Field } from "@/components/ui";
import { api } from "@/lib/api";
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
  const router = useRouter();
  const e = ENDPOINTS[kind];
  const [selected, setSelected] = useState<string[]>([]);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [returning, setReturning] = useState<QueueItem | null>(null);
  const [done, setDone] = useState<string | null>(null);
  // The preview only reads what would happen, so it confirms nothing; the panel it fills is the answer.
  const reviewing = useAction();

  const passed = (data: Preview | null | undefined) => data?.approvedCount ?? data?.confirmedCount ?? 0;
  const ranSummary = (data: Preview | null | undefined) => t(`${kind}.done`, { passed: passed(data), skipped: data?.skippedCount ?? 0 });
  const backSummary = () => t(`${kind}.sentBack`, { name: returning?.label ?? "" });

  // Both bulk endpoints want a six-digit code and nothing else (BulkApproveDtoValidator,
  // BulkConfirmPaymentsDtoValidator), so the form asks for that shape before the request goes out.
  const runForm = useForm<Preview>({
    fields: ["twoFactorCode"],
    toField: { twoFactorCode: "code" },
    check: (values: Values) => ({ code: rules.twoFactorCode(values.code) }),
    success: ranSummary,
  });

  // RejectPaymentDtoValidator, shared by both queues: a reason is required and up to 500 characters.
  const backForm = useForm<unknown>({
    fields: ["reason"],
    check: (values: Values) => ({ reason: rules.first(rules.required(values.reason), rules.maxLength(values.reason, 500)) }),
    success: backSummary,
  });

  const passing = preview ? passed(preview) : 0;

  function toggle(id: string, on: boolean) {
    setSelected((s) => (on ? [...s, id] : s.filter((x) => x !== id)));
    setPreview(null);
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
                    <button
                      type="button"
                      onClick={() => { setReturning(r); setPreview(null); backForm.reset(); }}
                      className="whitespace-nowrap text-sm font-semibold text-revoked hover:underline"
                    >
                      {t(`${kind}.back`)}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {reviewing.failure ? <Alert>{reviewing.failure}</Alert> : null}

        {returning ? (
          <form
            onSubmit={backForm.handle(async (values) => api.post(e.back(returning.id), { reason: values.reason }), () => {
              setDone(backSummary());
              setSelected((s) => s.filter((x) => x !== returning.id));
              setReturning(null);
              router.refresh();
            })}
            className="flex w-full max-w-xl flex-col gap-3 self-end rounded-lg border border-line p-5"
            noValidate
          >
            <h2 className="text-lg font-bold text-heading">{t(`${kind}.backTitle`, { name: returning.label })}</h2>
            <p className="text-sm text-ink-muted">{t(`${kind}.backNote`)}</p>
            <Field label={t("reason")} required autoFocus hint={t("reasonHint")} {...backForm.field("reason")} />
            <FormFooter
              form={backForm}
              submit={t(`${kind}.back`)}
              variant="danger"
              cancel={{ label: common("cancel"), onClick: () => { setReturning(null); backForm.reset(); } }}
            />
          </form>
        ) : preview ? (
          <form
            onSubmit={runForm.handle(async (values) => api.post<Preview>(e.run, { [e.ids]: selected, twoFactorCode: values.code }), (data) => {
              setDone(ranSummary(data));
              setSelected([]);
              setPreview(null);
              router.refresh();
            })}
            className="flex w-full max-w-xl flex-col gap-3 self-end rounded-lg border border-line p-5"
            noValidate
          >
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
                <Field label={action("code")} required inputMode="numeric" autoComplete="one-time-code" hint={t("codeHint")} {...runForm.field("code")} />
                <FormFooter
                  form={runForm}
                  submit={t(`${kind}.run`, { count: passing })}
                  cancel={{ label: common("cancel"), onClick: () => { setPreview(null); runForm.reset(); } }}
                />
              </>
            ) : null}
          </form>
        ) : (
          <div className="flex justify-end">
            <Button
              disabled={reviewing.busy || selected.length === 0}
              onClick={() => void reviewing.run(
                () => api.post<Preview>(e.preview, { [e.ids]: selected }),
                null,
                (data) => setPreview(data ?? null),
                t("reviewFailed"),
              )}
            >
              {reviewing.busy ? common("loading") : t(`${kind}.runSelected`, { count: selected.length })}
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}
