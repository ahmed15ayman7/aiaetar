"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { useToast } from "@/components/ui/toast";
import { Alert, Button, Field } from "@/components/ui";
import { api } from "@/lib/api";
import { errorsFor, firstError, focusFirst } from "@/lib/form-errors";
import * as rules from "@/lib/rules";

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
  const v = useTranslations("validation");
  const toast = useToast();
  const router = useRouter();
  const [mode, setMode] = useState<Mode | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function send(path: string, body?: unknown) {
    setBusy(true);
    setError(null);
    const result = await api.post(`certificates/${id}/${path}`, body);
    setBusy(false);
    if (!result.success) {
      // The API keys its refusals by the field it refused; each one lands under that field, and anything the form
      // cannot place is reported in the toast rather than swallowed.
      const mapped = errorsFor(result, ["twoFactorCode", "reason", "note"]);
      const placed: Record<string, string> = {};
      if (mapped.twoFactorCode) placed.code = mapped.twoFactorCode;
      if (mapped.reason) placed.reason = mapped.reason;
      if (mapped.note) placed.note = mapped.note;
      setErrors(placed);
      if (Object.keys(placed).length) focusFirst(placed);
      else setError(firstError(result, common("error")));
      toast(firstError(result, common("error")), "error");
      return;
    }
    setMode(null);
    toast(t(`action.done.${path === "submit" ? "submit" : path}`));
    router.refresh();
  }

  function open(next: Mode) {
    setMode(next);
    setReason("");
    setError(null);
    setErrors({});
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    // The API's rules for each action: a six-digit code where one is asked for, a reason of up to 500 characters on
    // return, a chosen reason type plus a note of up to 1000 on suspend, revoke and reinstate.
    const found: Record<string, string> = {};
    const put = (field: string, rule: rules.RuleError) => {
      if (rule) found[field] = v(rule.key, rule.values);
    };
    if (mode === "return") {
      put("reason", rules.first(rules.required(form.reason), rules.maxLength(form.reason, 500)));
    }
    if (mode === "suspend" || mode === "revoke") {
      if (!reason) found.reason = v("required");
      put("note", rules.first(rules.required(form.note), rules.maxLength(form.note, 1000)));
    }
    if (mode === "reinstate") {
      put("note", rules.first(rules.required(form.note), rules.maxLength(form.note, 1000)));
    }
    if (mode !== "return") put("code", rules.twoFactorCode(form.code));
    setErrors(found);
    if (Object.keys(found).length) {
      focusFirst(found);
      toast(v("checkFields"), "error");
      return;
    }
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
  const code = <Field name="code" label={t("action.code")} required inputMode="numeric" autoComplete="one-time-code"
    hint={t("action.codeHint")} error={errors.code} />;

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
        <form onSubmit={submit} className="flex w-full max-w-xl flex-col gap-4 rounded-lg border border-line bg-surface p-5 shadow-card" noValidate>
          <h2 className="text-lg font-bold text-heading">{buttons.find(([k]) => k === mode)?.[1]}</h2>
          {mode === "revoke" ? <Alert>{t("action.revokeNotice")}</Alert> : mode === "suspend" ? <Alert tone="warning">{t("action.suspendNotice")}</Alert> : null}
          {mode === "return" ? <Field name="reason" label={t("action.returnReason")} hint={t("action.returnHint")} required error={errors.reason} /> : null}
          {reasons ? (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-semibold text-ink">{t("action.reasonType")}</legend>
              <div className="flex flex-wrap gap-2">
                {reasons.map((r) => (
                  <label key={r} className={`cursor-pointer rounded-full border px-3 py-1 text-sm ${reason === r ? "border-navy bg-navy text-on-navy" : "border-line-strong text-ink"}`}>
                    <input type="radio" name="reasonType" value={r} checked={reason === r} onChange={() => setReason(r)} className="sr-only" />
                    {t(`reason.${r}`)}
                  </label>
                ))}
              </div>
              {errors.reason ? <span className="text-[13px] text-revoked">{errors.reason}</span> : <span className="text-[13px] text-ink-muted">{t("action.chooseReason")}</span>}
            </fieldset>
          ) : null}
          {reasons || mode === "reinstate" ? <Field name="note" label={t(mode === "reinstate" ? "action.decision" : "action.note")} required
            hint={t("action.noteHint")} error={errors.note} /> : null}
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
