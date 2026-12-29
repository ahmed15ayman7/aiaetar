"use client";

import { Hash, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useForm } from "@/components/form";
import { Columns, Legend, Life } from "@/components/portal/charts";
import { Btn, Card, Code, FileField, FileLink, FormFoot, Late, LinkBtn, Modal, Num, Page, Table, Tag, TextField, useDates, useMoney, useNeedsFile } from "@/components/portal/kit";
import { api } from "@/lib/api";
import type { PortalPayment, PortalPayments } from "@/lib/portal";
import * as rules from "@/lib/rules";

const states = ["Due", "Sent", "Paid"] as const;
const color = { Due: "var(--c1)", Sent: "var(--c3)", Paid: "var(--c2)" };
const tone = { Due: "warn", Sent: "wait", Paid: "ok" };

export function PaymentsView({ data, pay }: { data: PortalPayments; pay?: string }) {
  const t = useTranslations("portal.payments");
  const { date, month } = useDates();
  const money = useMoney();
  const { payments } = data;
  const [sending, setSending] = useState<PortalPayment | null>(payments.find((p) => p.cohortId === pay && p.state !== "Paid") ?? null);
  const sum = (s: string) => payments.filter((p) => p.state === s).reduce((a, p) => a + p.amount, 0);
  const months = [...new Set(payments.map((p) => p.startDate.slice(0, 7)))].sort().slice(-8);
  const label = (m: string) => `${month(m)} ${m.slice(0, 4)}`;
  return (
    <Page section="payments" title={t("title")} sub={t("sub")}>
      <div className="fp-g2">
        <Card title={t("standing")}>
          <div className="fp-pad fp-money">
            <div className="fp-split" aria-hidden>{states.map((s) => <i key={s} style={{ flexGrow: sum(s), background: color[s] }} />)}</div>
            {states.map((s) => <div key={s}><small><i style={{ background: color[s] }} />{t(`state.${s}`)}</small><b><Num v={sum(s)} id={`p-${s}`} fmt={money} /></b></div>)}
          </div>
        </Card>
        <Card title={t("byMonth")} sub={t("thousands")} table={{ h: [t("month"), t("amount"), t("status")], r: payments.map((p) => [label(p.startDate), money(p.amount), t(`state.${p.state}`)]) }}>
          {payments.length ? (
            <>
              <Columns id="pay" fmt={(n) => String(Math.round(n / 100) / 10)} data={months.map((m) => ({ label: label(m), bars: states.map((s) => {
                const value = payments.filter((p) => p.state === s && p.startDate.startsWith(m)).reduce((a, p) => a + p.amount, 0);
                return { value, color: color[s], tip: `${money(value)}|${label(m)}|${t(`state.${s}`)}` };
              }) }))} />
              <Legend items={states.map((s) => [color[s], t(`state.${s}`)])} />
            </>
          ) : <p className="fp-empty">{t("empty")}</p>}
        </Card>
      </div>
      <Card title={t("courses")}>
        <Table empty={t("empty")} h={[t("course"), t("amount"), t("reference"), t("status"), ""]} r={payments.map((p) => [
          <span key="c"><b>{p.program}</b><small><Code>{p.code}</Code> · {date(p.startDate)}</small></span>,
          <b key="a">{money(p.amount)}</b>, p.reference ? <Code key="r">{p.reference}</Code> : "—",
          <span key="s"><Tag k={tone[p.state]}>{t(`state.${p.state}`)}</Tag>{p.rejection ? <small className="fp-late">{t("rejected", { reason: p.rejection })}</small> : null}</span>,
          <div key="b" className="fp-row fp-nw">
            {p.hasFile ? <FileLink path={`payments/${p.cohortId}/file`}>{t("openReceipt")}</FileLink> : null}
            {p.state === "Due" ? <Btn k="fp-s" icon={<Upload className="fp-i" />} onClick={() => setSending(p)}>{t("upload")}</Btn> : null}
          </div>,
        ])} />
      </Card>
      <Card title={t("contract")} act={<LinkBtn k="fp-s" href="/portal/requests?new=ContractRenewal">{t("renew")}</LinkBtn>}
        sub={data.contractNumber ? <><Code>{data.contractNumber}</Code>{data.contractEndsOn ? <> · {t("ends", { date: date(data.contractEndsOn) })} · <Late iso={data.contractEndsOn} /></> : null}</> : undefined}>
        {data.contractStartsOn && data.contractEndsOn
          ? <><Life id="contract" items={[{ kind: "Contract", title: t("contractShort"), number: data.contractNumber, from: data.contractStartsOn, until: data.contractEndsOn }]} /><Legend items={[["var(--c2)", t("running")], ["var(--c1)", t("soon")], ["var(--bad)", t("today")]]} /></>
          : <p className="fp-empty">{t("noContract")}</p>}
      </Card>
      {sending ? <Modal title={t("sendTitle")} onClose={() => setSending(null)}><Receipt payment={sending} close={() => setSending(null)} /></Modal> : null}
    </Page>
  );
}

function Receipt({ payment, close }: { payment: PortalPayment; close: () => void }) {
  const t = useTranslations("portal.payments");
  const money = useMoney();
  const router = useRouter();
  const needsFile = useNeedsFile();
  const form = useForm<PortalPayments>({ fields: ["reference", "file"], draft: false, success: t("sent"), check: (v) => ({ reference: rules.first(rules.required(v.reference), rules.maxLength(v.reference, 64)) }) });
  return (
    <form className="fp-body" noValidate onSubmit={form.handle(async (_, data) => needsFile(data) ?? api.upload(`portal/payments/${payment.cohortId}/receipt`, data), () => { close(); router.refresh(); })}>
      <p className="fp-note">{payment.program}<br /><b className="fp-amt">{money(payment.amount)}</b></p>
      <TextField label={t("referenceLabel")} dir="ltr" maxLength={64} icon={<Hash className="fp-i" />} autoComplete="off" {...form.field("reference")} />
      <FileField label={t("receipt")} {...form.field("file")} />
      <FormFoot busy={form.busy} failure={form.failure} submit={t("send")} onCancel={close} />
    </form>
  );
}
