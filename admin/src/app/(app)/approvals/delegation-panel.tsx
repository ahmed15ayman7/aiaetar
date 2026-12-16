"use client";

import { UserCheck } from "lucide-react";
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
  const [shown, setShown] = useState(false);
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
    <div style={{ position: "relative" }}>
      <Button variant="outline" aria-expanded={shown} onClick={() => setShown(!shown)}>
        <UserCheck className="ai-icon" aria-hidden />
        {t("open")}
        {delegations.length ? <span className="ai-table-n ai-mono">{delegations.length}</span> : null}
      </Button>
      {shown ? (
    <Card title={t("title")} className="pop" style={{ width: "min(560px, calc(100vw - 32px))", boxShadow: "var(--shadow-dialog)" }}>
      <div className="stack">
        <p className="muted small" style={{ margin: 0 }}>{t("note")}</p>
        {delegations.length ? (
          <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>
            {delegations.map((d) => (
              <li key={d.id} className="list-row">
                <span className="ai-row">
                  <b>{d.delegateName}</b>
                  <bdi className="ai-mono muted small">{`${day(d.startsAt)} → ${day(d.endsAt)}`}</bdi>
                  <StatusBadge status={d.isActive ? "Issued" : "PendingApproval"} label={t(d.isActive ? "active" : "scheduled")} />
                </span>
                <Button size="sm" variant="outline" disabled={busy} onClick={() => void end(d.id)}>{t("end")}</Button>
              </li>
            ))}
          </ul>
        ) : null}
        {error && !open ? <Alert>{error}</Alert> : null}
        {open ? (
          <form onSubmit={start} className="stack">
            <div className="grid-3">
              <label className="ai-field">
                <span className="ai-field-label">{t("delegate")}</span>
                <select name="delegate" required className="ai-select">
                  {delegates.map((u) => <option key={u.id} value={u.id}>{u.roleDisplayName ? `${u.fullName} · ${u.roleDisplayName}` : u.fullName}</option>)}
                </select>
              </label>
              <Field name="from" type="date" label={t("from")} required defaultValue={today} min={today} />
              <Field name="until" type="date" label={t("until")} required min={today} />
            </div>
            {error ? <Alert>{error}</Alert> : null}
            <div className="panel-actions" style={{ marginTop: 0 }}>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>{common("cancel")}</Button>
              <Button type="submit" disabled={busy}>{busy ? common("loading") : t("start")}</Button>
            </div>
          </form>
        ) : delegates.length ? (
          <Button variant="outline" style={{ justifySelf: "end" }} onClick={() => setOpen(true)}>{t("open")}</Button>
        ) : (
          <p className="muted small" style={{ margin: 0 }}>{t("noDelegates")}</p>
        )}
      </div>
    </Card>
      ) : null}
    </div>
  );
}
