"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { FormFooter, useAction, useForm, type Values } from "@/components/form";
import { Alert, Button, Field, FieldError } from "@/components/ui";
import { Dialog } from "@/components/dialog";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";

type Mode = "approve" | "return" | "suspend" | "reinstate" | "revoke";

const REASONS: Partial<Record<Mode, string[]>> = {
  suspend: ["MaterialChangeWithoutReassessment", "SeriousNonconformity", "StandardRevised", "Misuse"],
  revoke: ["Forgery", "MaterialError", "NotEligible", "AdministrativeDecision"],
};

// The buttons a document's state and the reader's permissions allow, and the one form each opens. The backend
// re-checks every rule (state, permission, 2FA, preparer ≠ approver); this only hides what can't succeed. Every
// action runs through the shared form foundation, so the code, the reason and the note are refused in the same
// words and in the same place whichever side refuses them.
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
  // The reason type that is filled in, so the choice is visible as a chip before the form is sent.
  const [reason, setReason] = useState("");
  // Sending a draft for approval asks for nothing, so it is a button rather than a form.
  const action = useAction();

  // The API's rules for each action: a six-digit code wherever one is asked for, a reason of up to 500 characters
  // on return, a chosen reason type plus a note of up to 1000 on suspend, revoke and reinstate.
  //
  // The acknowledgement box is the one guard here that is deliberately NOT a mirror of the API. The API does not
  // check it, because a script that suspends or revokes a document has nothing to confirm; this is a confirmation
  // for the person on this screen, on the two actions that cannot be taken back. It is worded as a prompt rather
  // than as a validation error so it does not read like a server rule, and it lives here rather than in the rules
  // module for the same reason.
  function check(values: Values): Record<string, rules.RuleError> {
    const note = () => rules.first(rules.required(values.note), rules.maxLength(values.note, 1000));
    const ack: rules.RuleError = values.ack ? null : { key: "confirmNotice" };
    if (mode === "return") return { reason: rules.first(rules.required(values.reason), rules.maxLength(values.reason, 500)) };
    if (mode === "suspend" || mode === "revoke") return { reason: rules.required(values.reason), note: note(), ack, code: rules.twoFactorCode(values.code) };
    if (mode === "reinstate") return { note: note(), code: rules.twoFactorCode(values.code) };
    return { code: rules.twoFactorCode(values.code) };
  }

  const form = useForm<unknown>({
    fields: ["twoFactorCode", "reason", "note"],
    toField: { twoFactorCode: "code" },
    check,
    success: () => t(`action.done.${mode}`),
  });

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

  return (
    <div className="flex w-full flex-col items-end gap-3 sm:w-auto">
      <div className="flex flex-wrap justify-end gap-3">
        {buttons.map(([key, label, variant]) =>
          key === "submit" ? (
            <Button
              key={key}
              variant={variant}
              disabled={action.busy}
              onClick={() => void action.run(() => api.post(`certificates/${id}/submit`), t("action.done.submit"), () => router.refresh())}
            >
              {action.busy ? common("loading") : label}
            </Button>
          ) : (
            <Button
              key={key}
              variant={variant}
              disabled={form.busy}
              aria-expanded={mode === key}
              onClick={() => { setMode(key); setReason(""); form.reset(); }}
            >
              {label}
            </Button>
          ),
        )}
      </div>
      {action.failure && !mode ? <Alert>{action.failure}</Alert> : null}

      <Dialog
        open={mode !== null}
        onClose={() => setMode(null)}
        tone={mode === "revoke" || mode === "suspend" ? "danger" : "info"}
        title={buttons.find(([k]) => k === mode)?.[1] ?? ""}
      >
        {mode ? (
        <form
          onSubmit={form.handle(async (values) => {
            if (mode === "approve") return api.post(`certificates/${id}/approve`, { twoFactorCode: values.code });
            if (mode === "return") return api.post(`certificates/${id}/return`, { reason: values.reason });
            if (mode === "reinstate") return api.post(`certificates/${id}/reinstate`, { note: values.note, twoFactorCode: values.code });
            return api.post(`certificates/${id}/${mode}`, { reason: values.reason, note: values.note, twoFactorCode: values.code });
          }, () => { setMode(null); router.refresh(); })}
          className="flex flex-col gap-4"
          noValidate
        >
          {mode === "revoke" ? <Alert>{t("action.revokeNotice")}</Alert> : mode === "suspend" ? <Alert tone="warning">{t("action.suspendNotice")}</Alert> : null}
          {mode === "return" ? (
            <Field label={t("action.returnReason")} hint={t("action.returnHint")} required {...form.field("reason")} />
          ) : null}
          {reasons ? (
            <fieldset
              id="f-reason"
              tabIndex={-1}
              aria-invalid={form.errors.reason ? true : undefined}
              aria-describedby={form.errors.reason ? "f-reason-error" : "f-reason-hint"}
              className="flex flex-col gap-2"
            >
              <legend className="mb-1 text-sm font-semibold text-ink">{t("action.reasonType")}</legend>
              <div className="flex flex-wrap gap-2">
                {reasons.map((r) => (
                  <label key={r} className={`cursor-pointer rounded-full border px-3 py-1 text-sm ${reason === r ? "border-navy bg-navy text-on-navy" : "border-line-strong text-ink"}`}>
                    <input
                      type="radio"
                      name="reason"
                      value={r}
                      checked={reason === r}
                      onChange={() => setReason(r)}
                      onBlur={form.field("reason").onBlur}
                      className="sr-only"
                    />
                    {t(`reason.${r}`)}
                  </label>
                ))}
              </div>
              {form.errors.reason ? (
                <span id="f-reason-error" className="text-[13px] text-revoked">{form.errors.reason}</span>
              ) : (
                <span id="f-reason-hint" className="text-[13px] text-ink-muted">{t("action.chooseReason")}</span>
              )}
            </fieldset>
          ) : null}
          {reasons || mode === "reinstate" ? (
            <Field label={t(mode === "reinstate" ? "action.decision" : "action.note")} hint={t("action.noteHint")} required {...form.field("note")} />
          ) : null}
          {reasons ? (
            <div className="flex flex-col gap-1.5">
              <label className="flex items-start gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  id="f-ack"
                  name="ack"
                  className="mt-1"
                  onBlur={form.field("ack").onBlur}
                  aria-invalid={form.errors.ack ? true : undefined}
                  aria-describedby={form.errors.ack ? "f-ack-error" : undefined}
                />
                {t(mode === "revoke" ? "action.revokeAck" : "action.suspendAck")}
              </label>
              <FieldError name="ack" error={form.errors.ack} />
            </div>
          ) : null}
          {mode === "return" ? null : (
            <Field label={t("action.code")} required inputMode="numeric" autoComplete="one-time-code" hint={t("action.codeHint")} {...form.field("code")} />
          )}
          <FormFooter
            form={form}
            submit={buttons.find(([k]) => k === mode)?.[1]}
            variant={mode === "revoke" ? "danger" : "primary"}
            cancel={{ label: common("cancel"), onClick: () => setMode(null) }}
          />
        </form>
        ) : null}
      </Dialog>
    </div>
  );
}
