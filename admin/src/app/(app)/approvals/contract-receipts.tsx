"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Dialog } from "@/components/dialog";
import { FormFooter, useForm } from "@/components/form";
import { Button, Card, Field } from "@/components/ui";
import { api } from "@/lib/api";
import { day } from "@/lib/format";
import * as rules from "@/lib/rules";

export type ContractReceipt = {
  id: string; code: string; programTitle: string; facilityName?: string | null; contractAmount?: number | null;
  contractReceiptRef?: string | null; contractReceiptFileId?: string | null; contractReceiptAt?: string | null;
};

// The transfer receipts facilities uploaded from their portal, one per training cohort. Confirming needs the second
// factor, like the trainees' transfers above it.
export function ContractReceipts({ rows }: { rows: ContractReceipt[] }) {
  const t = useTranslations("approvals.contract");
  const p = useTranslations("approvals.pay");
  const money = useTranslations("approvals");
  const [open, setOpen] = useState<{ row: ContractReceipt; confirm: boolean } | null>(null);
  return (
    <Card title={t("title")}>
      <ul className="flex flex-col divide-y divide-line">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="font-semibold">{r.facilityName} · {money("money", { amount: (r.contractAmount ?? 0).toLocaleString("en-US") })}</p>
              <p className="text-[13px] text-ink-muted">{r.programTitle} · <bdi className="ai-mono">{r.code}</bdi> · {p("ref")} <bdi className="ai-mono">{r.contractReceiptRef}</bdi> · {day(r.contractReceiptAt)}</p>
            </div>
            <div className="ai-row">
              {r.contractReceiptFileId ? <a href={`/api/backend/files/${r.contractReceiptFileId}`} target="_blank" rel="noreferrer" className="text-accent-ink hover:underline">{p("receipt")}</a> : null}
              <Button size="sm" variant="danger" onClick={() => setOpen({ row: r, confirm: false })}>{p("back")}</Button>
              <Button size="sm" onClick={() => setOpen({ row: r, confirm: true })}>{t("confirm")}</Button>
            </div>
          </li>
        ))}
      </ul>
      <Dialog open={open !== null} onClose={() => setOpen(null)} tone={open?.confirm === false ? "danger" : "info"} title={open ? t(open.confirm ? "confirmTitle" : "backTitle", { name: open.row.facilityName ?? open.row.code }) : ""} body={open ? t(open.confirm ? "confirmNote" : "backNote") : undefined}>
        {open ? <Decision {...open} close={() => setOpen(null)} /> : null}
      </Dialog>
    </Card>
  );
}

function Decision({ row, confirm, close }: { row: ContractReceipt; confirm: boolean; close: () => void }) {
  const t = useTranslations("approvals");
  const code = useTranslations("certificate.action");
  const common = useTranslations("common");
  const router = useRouter();
  const form = useForm<unknown>({
    fields: confirm ? ["paymentRef", "twoFactorCode"] : ["reason"], toField: { twoFactorCode: "code" }, idPrefix: "receipt", success: t(confirm ? "contract.confirmed" : "contract.sentBack"),
    check: (v): Record<string, rules.RuleError> => confirm
      ? { paymentRef: rules.first(rules.required(v.paymentRef), rules.maxLength(v.paymentRef, 64)), code: rules.twoFactorCode(v.code) }
      : { reason: rules.first(rules.required(v.reason), rules.maxLength(v.reason, 500)) },
  });
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={form.handle((v) => confirm
        ? api.post(`cohorts/${row.id}/contract-payment/confirm`, { paymentRef: v.paymentRef, twoFactorCode: v.code })
        : api.post(`cohorts/${row.id}/contract-receipt/reject`, { reason: v.reason }), () => { close(); router.refresh(); })}
    >
      {confirm ? (
        <>
          <Field label={t("pay.ref")} required maxLength={64} dir="ltr" defaultValue={row.contractReceiptRef ?? ""} {...form.field("paymentRef")} />
          <Field label={code("code")} required inputMode="numeric" autoComplete="one-time-code" hint={t("codeHint")} {...form.field("code")} />
        </>
      ) : <Field label={t("reason")} required maxLength={500} {...form.field("reason")} />}
      <FormFooter form={form} submit={t(confirm ? "contract.confirm" : "pay.back")} variant={confirm ? "primary" : "danger"} cancel={{ label: common("cancel"), onClick: close }} />
    </form>
  );
}
