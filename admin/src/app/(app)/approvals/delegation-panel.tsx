"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Alert, Button, Card, Field, StatusBadge } from "@/components/ui";
import { api } from "@/lib/api";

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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const today = new Date().toISOString().slice(0, 10);

  async function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    setBusy(true);
    setError(null);
    // From the start of the first day to the end of the last one.
    const result = await api.post("certificates/delegations", {
      delegateUserId: form.delegate,
      startsAt: new Date(`${form.from}T00:00:00`).toISOString(),
      endsAt: new Date(`${form.until}T23:59:59`).toISOString(),
    });
    setBusy(false);
    if (!result.success) return setError(Object.values(result.errors ?? {}).flat()[0] ?? result.message ?? common("error"));
    setOpen(false);
    router.refresh();
  }

  async function end(id: string) {
    setBusy(true);
    const result = await api.del(`certificates/delegations/${id}`);
    setBusy(false);
    if (!result.success) return setError(result.message ?? common("error"));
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
          <form onSubmit={start} className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-ink">{t("delegate")}</span>
                <select name="delegate" required className="h-11 rounded-md border border-line-strong bg-surface px-3 text-[15px] text-ink">
                  {delegates.map((u) => <option key={u.id} value={u.id}>{u.roleDisplayName ? `${u.fullName} · ${u.roleDisplayName}` : u.fullName}</option>)}
                </select>
              </label>
              <Field name="from" type="date" label={t("from")} required defaultValue={today} min={today} />
              <Field name="until" type="date" label={t("until")} required min={today} />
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
