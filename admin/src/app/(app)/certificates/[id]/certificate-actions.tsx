"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Alert, Button, Field } from "@/components/ui";
import { api } from "@/lib/api";

type Mode = "approve" | "return" | "suspend" | "reinstate" | "revoke";

const REASONS: Partial<Record<Mode, string[]>> = {
  suspend: ["MaterialChangeWithoutReassessment", "SeriousNonconformity", "StandardRevised", "Misuse"],
  revoke: ["Forgery", "MaterialError", "NotEligible", "AdministrativeDecision"],
};

// The buttons a document's state and the reader's permissions allow, and the one form each opens. The backend
// re-checks every rule (state, permission, 2FA, preparer ≠ approver); this only hides what can't succeed.
export function CertificateActions({ id, status, pendingVersion, can }: {
  id: string;
  status: string;
  pendingVersion: number | null;
  can: { draft: boolean; approve: boolean; revoke: boolean };
}) {
  const t = useTranslations("certificate");
  const common = useTranslations("common");
  const router = useRouter();
  const [mode, setMode] = useState<Mode | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(path: string, body?: unknown) {
    setBusy(true);
    setError(null);
    const result = await api.post(`certificates/${id}/${path}`, body);
    setBusy(false);
    if (!result.success) return setError(Object.values(result.errors ?? {}).flat()[0] ?? result.message ?? common("error"));
    setMode(null);
    router.refresh();
  }

  function open(next: Mode) {
    setMode(next);
    setReason("");
    setError(null);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    if (mode === "approve") void send("approve", { twoFactorCode: form.code });
    else if (mode === "return") void send("return", { reason: form.reason });
    else if (mode === "reinstate") void send("reinstate", { note: form.note, twoFactorCode: form.code });
    else if (mode) void send(mode, { reason, note: form.note, twoFactorCode: form.code });
  }

  const awaiting = status === "PendingApproval" || pendingVersion !== null;
  const buttons: (readonly [Mode | "submit", string, "primary" | "outline" | "danger"])[] = [
    ...(can.draft && (status === "Draft" || status === "Returned") ? [["submit", t("action.submit"), "primary"] as const] : []),
    ...(can.approve && awaiting ? [["approve", t(status === "PendingApproval" ? "action.approve" : "action.approveCorrection"), "primary"] as const, ["return", t("action.return"), "outline"] as const] : []),
    ...(can.revoke && status === "Issued" ? [["suspend", t("action.suspend"), "outline"] as const] : []),
    ...(can.revoke && status === "Suspended" ? [["reinstate", t("action.reinstate"), "outline"] as const] : []),
    ...(can.revoke && (status === "Issued" || status === "Suspended") ? [["revoke", t("action.revoke"), "danger"] as const] : []),
  ];
  if (buttons.length === 0) return null;

  const reasons = mode ? REASONS[mode] : undefined;
  const code = <Field name="code" label={t("action.code")} required inputMode="numeric" autoComplete="one-time-code" maxLength={8} />;

  return (
    <div className="flex w-full flex-col items-end gap-3 sm:w-auto">
      <div className="flex flex-wrap justify-end gap-3">
        {buttons.map(([key, label, variant]) => (
          <Button
            key={key}
            variant={variant}
            disabled={busy}
            aria-expanded={key === "submit" ? undefined : mode === key}
            onClick={() => (key === "submit" ? void send("submit") : open(key))}
          >
            {label}
          </Button>
        ))}
      </div>
      {error && !mode ? <Alert>{error}</Alert> : null}

      {mode ? (
        <form onSubmit={submit} className="flex w-full max-w-xl flex-col gap-4 rounded-lg border border-line bg-surface p-5 shadow-card">
          <h2 className="text-lg font-bold text-heading">{buttons.find(([k]) => k === mode)?.[1]}</h2>
          {mode === "revoke" ? <Alert>{t("action.revokeNotice")}</Alert> : mode === "suspend" ? <Alert tone="warning">{t("action.suspendNotice")}</Alert> : null}
          {mode === "return" ? <Field name="reason" label={t("action.returnReason")} hint={t("action.returnHint")} required maxLength={500} /> : null}
          {reasons ? (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-semibold text-ink">{t("action.reasonType")}</legend>
              <div className="flex flex-wrap gap-2">
                {reasons.map((r) => (
                  <label key={r} className={`cursor-pointer rounded-full border px-3 py-1 text-sm ${reason === r ? "border-navy bg-navy text-on-navy" : "border-line-strong text-ink"}`}>
                    <input type="radio" name="reasonType" value={r} checked={reason === r} onChange={() => setReason(r)} required className="sr-only" />
                    {t(`reason.${r}`)}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}
          {reasons || mode === "reinstate" ? <Field name="note" label={t(mode === "reinstate" ? "action.decision" : "action.note")} required maxLength={1000} /> : null}
          {reasons ? (
            <label className="flex items-start gap-2 text-sm text-ink">
              <input type="checkbox" required className="mt-1" />
              {t(mode === "revoke" ? "action.revokeAck" : "action.suspendAck")}
            </label>
          ) : null}
          {mode === "return" ? null : code}
          {error ? <Alert>{error}</Alert> : null}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setMode(null)}>{common("cancel")}</Button>
            <Button type="submit" variant={mode === "revoke" ? "danger" : "primary"} disabled={busy}>{busy ? common("loading") : buttons.find(([k]) => k === mode)?.[1]}</Button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
