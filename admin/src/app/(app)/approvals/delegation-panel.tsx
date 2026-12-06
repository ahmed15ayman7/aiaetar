"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { FormFooter, useAction, useForm, type Values } from "@/components/form";
import { Alert, Button, Card, Field, Select, StatusBadge } from "@/components/ui";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";

export type Delegation = { id: string; delegateName: string; startsAt: string; endsAt: string; isActive: boolean };
export type Delegate = { id: string; fullName: string; roleDisplayName?: string | null };

const day = (iso: string) => iso.slice(0, 10);

// Temporary approval delegation (prototype "Delegation"): the delegate approves documents and corrections only,
// must have 2FA on (the backend refuses otherwise), and the delegation ends by itself.
export function DelegationPanel({ delegations, delegates }: { delegations: Delegation[]; delegates: Delegate[] }) {
  const t = useTranslations("approvals.delegation");
  const common = useTranslations("common");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const today = new Date().toISOString().slice(0, 10);
  const ending = useAction();

  // CreateDelegationDtoValidator plus DelegationService.MaxDays: the delegate is required, the end has to be after
  // the start, the end cannot be in the past, and the whole span is at most 30 days.
  function check(values: Values): Record<string, rules.RuleError> {
    return {
      delegate: rules.required(values.delegate),
      from: rules.required(values.from),
      until: rules.first(
        rules.required(values.until),
        rules.endBeforeStart(values.from, values.until),
        rules.endInPast(values.until),
        rules.delegationSpan(values.from, values.until),
      ),
    };
  }

  const form = useForm<unknown>({
    // The API names the three fields itself; each refusal lands under the field the person typed in.
    fields: ["delegateUserId", "startsAt", "endsAt"],
    toField: { delegateUserId: "delegate", startsAt: "from", endsAt: "until" },
    check,
    success: t("started"),
  });

  return (
    <Card title={t("title")}>
      <div className="flex flex-col gap-4">
        <p className="text-sm text-ink-muted">{t("note")}</p>
        {delegations.length ? (
          <ul className="flex flex-col divide-y divide-line">
            {delegations.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
                <span className="flex items-center gap-2">
                  <b>{d.delegateName}</b>
                  <bdi className="font-mono text-[13px] text-ink-muted">{`${day(d.startsAt)} → ${day(d.endsAt)}`}</bdi>
                  <StatusBadge status={d.isActive ? "Issued" : "PendingApproval"} label={t(d.isActive ? "active" : "scheduled")} />
                </span>
                <Button
                  variant="outline"
                  disabled={ending.busy}
                  onClick={() => void ending.run(() => api.del(`certificates/delegations/${d.id}`), t("ended"), () => router.refresh())}
                >
                  {ending.busy ? common("loading") : t("end")}
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
        {ending.failure && !open ? <Alert>{ending.failure}</Alert> : null}
        {open ? (
          <form
            onSubmit={form.handle(async (values) => api.post("certificates/delegations", {
              delegateUserId: values.delegate,
              // From the start of the first day to the end of the last one.
              startsAt: new Date(`${values.from}T00:00:00`).toISOString(),
              endsAt: new Date(`${values.until}T23:59:59`).toISOString(),
            }), () => { setOpen(false); router.refresh(); })}
            className="flex flex-col gap-4"
            noValidate
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <Select label={t("delegate")} required hint={t("delegateHint")} {...form.field("delegate")}>
                {delegates.map((u) => <option key={u.id} value={u.id}>{u.roleDisplayName ? `${u.fullName} · ${u.roleDisplayName}` : u.fullName}</option>)}
              </Select>
              <Field type="date" label={t("from")} required defaultValue={today} min={today} hint={t("fromHint")} {...form.field("from")} />
              <Field type="date" label={t("until")} required min={today} hint={t("untilHint")} {...form.field("until")} />
            </div>
            <FormFooter form={form} submit={t("start")} cancel={{ label: common("cancel"), onClick: () => { setOpen(false); form.reset(); } }} />
          </form>
        ) : delegates.length ? (
          <Button variant="outline" className="self-end" onClick={() => { setOpen(true); form.reset(); }}>{t("open")}</Button>
        ) : (
          <p className="text-sm text-ink-muted">{t("noDelegates")}</p>
        )}
      </div>
    </Card>
  );
}
