"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { useToast } from "@/components/ui/toast";
import { Alert, Button, Card, Field, Select, StatusBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { errorsFor, firstError, focusFirst } from "@/lib/form-errors";
import * as rules from "@/lib/rules";

export type Delegation = { id: string; delegateName: string; startsAt: string; endsAt: string; isActive: boolean };
export type Delegate = { id: string; fullName: string; roleDisplayName?: string | null };

const day = (iso: string) => iso.slice(0, 10);

// Temporary approval delegation (prototype "Delegation"): the delegate approves documents and corrections only,
// must have 2FA on (the backend refuses otherwise), and the delegation ends by itself.
export function DelegationPanel({ delegations, delegates }: { delegations: Delegation[]; delegates: Delegate[] }) {
  const t = useTranslations("approvals.delegation");
  const common = useTranslations("common");
  const v = useTranslations("validation");
  const toast = useToast();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const today = new Date().toISOString().slice(0, 10);

  // CreateDelegationDtoValidator plus DelegationService.MaxDays: the delegate is required, the end has to be after
  // the start, the end cannot be in the past, and the whole span is at most 30 days.
  function check(form: Record<string, string>): Record<string, string> {
    const found: Record<string, string> = {};
    const put = (field: string, rule: rules.RuleError) => {
      if (rule) found[field] = v(rule.key, rule.values);
    };
    put("delegate", rules.required(form.delegate));
    put("from", rules.required(form.from));
    put("until", rules.first(rules.required(form.until), rules.endBeforeStart(form.from, form.until), rules.endInPast(form.until), rules.delegationSpan(form.from, form.until)));
    return found;
  }

  async function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    const found = check(form);
    setErrors(found);
    setError(null);
    if (Object.keys(found).length) {
      focusFirst(found);
      toast(v("checkFields"), "error");
      return;
    }
    setBusy(true);
    // From the start of the first day to the end of the last one.
    const result = await api.post("certificates/delegations", {
      delegateUserId: form.delegate,
      startsAt: new Date(`${form.from}T00:00:00`).toISOString(),
      endsAt: new Date(`${form.until}T23:59:59`).toISOString(),
    });
    setBusy(false);
    if (!result.success) {
      // The API names the field it refused; the form names the same field, so the message lands under it.
      const mapped = errorsFor(result, ["delegateUserId", "startsAt", "endsAt"]);
      const placed: Record<string, string> = {};
      if (mapped.delegateUserId) placed.delegate = mapped.delegateUserId;
      if (mapped.startsAt) placed.from = mapped.startsAt;
      if (mapped.endsAt) placed.until = mapped.endsAt;
      setErrors(placed);
      if (Object.keys(placed).length) focusFirst(placed);
      else setError(firstError(result, common("error")));
      toast(firstError(result, common("error")), "error");
      return;
    }
    setOpen(false);
    setErrors({});
    toast(t("started"));
    router.refresh();
  }

  async function end(id: string) {
    setBusy(true);
    const result = await api.del(`certificates/delegations/${id}`);
    setBusy(false);
    if (!result.success) {
      setError(result.message ?? common("error"));
      toast(firstError(result, common("error")), "error");
      return;
    }
    toast(t("ended"));
    router.refresh();
  }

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
                <Button variant="outline" disabled={busy} onClick={() => void end(d.id)}>{t("end")}</Button>
              </li>
            ))}
          </ul>
        ) : null}
        {error && !open ? <Alert>{error}</Alert> : null}
        {open ? (
          <form onSubmit={start} className="flex flex-col gap-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-3">
              <Select name="delegate" label={t("delegate")} required hint={t("delegateHint")} error={errors.delegate}>
                {delegates.map((u) => <option key={u.id} value={u.id}>{u.roleDisplayName ? `${u.fullName} · ${u.roleDisplayName}` : u.fullName}</option>)}
              </Select>
              <Field name="from" type="date" label={t("from")} required defaultValue={today} min={today}
                hint={t("fromHint")} error={errors.from} />
              <Field name="until" type="date" label={t("until")} required min={today}
                hint={t("untilHint")} error={errors.until} />
            </div>
            {error ? <Alert>{error}</Alert> : null}
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>{common("cancel")}</Button>
              <Button type="submit" disabled={busy}>{busy ? common("loading") : t("start")}</Button>
            </div>
          </form>
        ) : delegates.length ? (
          <Button variant="outline" className="self-end" onClick={() => setOpen(true)}>{t("open")}</Button>
        ) : (
          <p className="text-sm text-ink-muted">{t("noDelegates")}</p>
        )}
      </div>
    </Card>
  );
}
