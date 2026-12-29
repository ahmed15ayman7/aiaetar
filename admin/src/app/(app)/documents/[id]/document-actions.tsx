"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { FormFooter, useAction, useForm, type Values } from "@/components/form";
import { Alert, Button, Field } from "@/components/ui";
import { Dialog } from "@/components/dialog";
import { usePasskeyButton } from "@/components/passkey-button";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";

type Mode = "approve" | "withdraw";

// Submit, approve (second factor: the code or a passkey) or withdraw with a reason. The backend re-checks the state,
// the permission and the second factor; this only hides what cannot succeed.
export function DocumentActions({ id, status, can }: { id: string; status: string; can: { draft: boolean; approve: boolean } }) {
  const t = useTranslations("document.action");
  const common = useTranslations("common");
  const router = useRouter();
  const [mode, setMode] = useState<Mode | null>(null);
  // Withdrawing cannot be undone, so the form asks once more before it sends.
  const [pending, setPending] = useState<{ reason: string; code: string } | null>(null);
  // Sending a draft for approval asks for nothing, so it is a button rather than a form.
  const sending = useAction();
  const withdrawing = useAction();

  // DocumentValidators: the code and the reason are the two fields the API can refuse.
  function check(values: Values): Record<string, rules.RuleError> {
    if (mode === "withdraw") {
      return {
        reason: rules.first(rules.required(values.reason), rules.maxLength(values.reason, 500)),
        code: rules.twoFactorCode(values.code),
      };
    }
    return { code: rules.twoFactorCode(values.code) };
  }

  const form = useForm<unknown>({
    fields: ["twoFactorCode", "reason"],
    toField: { twoFactorCode: "code" },
    check,
    success: () => t(`done.${mode}`),
  });

  const approve = (twoFactorCode: string) => api.post(`documents/${id}/approve`, { twoFactorCode });
  const approved = () => { setMode(null); router.refresh(); };
  const passkey = usePasskeyButton({ open: mode === "approve", run: approve, success: t("done.approve"), onSuccess: approved, disabled: form.busy });

  const buttons: (readonly [Mode | "submit", string, "primary" | "outline" | "danger"])[] = [
    ...(can.draft && status === "Draft" ? [["submit", t("submit"), "primary"] as const] : []),
    ...(can.approve && status === "PendingApproval" ? [["approve", t("approve"), "primary"] as const] : []),
    ...(can.approve && status === "Issued" ? [["withdraw", t("withdraw"), "danger"] as const] : []),
  ];
  if (buttons.length === 0) return null;

  return (
    <div className="flex w-full flex-col items-end gap-3 sm:w-auto">
      <div className="flex flex-wrap justify-end gap-3">
        {buttons.map(([key, label, variant]) =>
          key === "submit" ? (
            <Button
              key={key}
              variant={variant}
              disabled={sending.busy}
              onClick={() => void sending.run(() => api.post(`documents/${id}/submit`), t("done.submit"), () => router.refresh())}
            >
              {sending.busy ? common("loading") : label}
            </Button>
          ) : (
            <Button
              key={key}
              variant={variant}
              disabled={form.busy}
              aria-expanded={mode === key}
              onClick={() => { setMode(key); setPending(null); form.reset(); passkey.reset(); }}
            >
              {label}
            </Button>
          ),
        )}
      </div>
      {sending.failure && !mode ? <Alert>{sending.failure}</Alert> : null}

      <Dialog
        open={mode !== null}
        onClose={() => { setMode(null); setPending(null); withdrawing.reset(); }}
        tone={mode === "withdraw" ? "danger" : "info"}
        title={pending ? t("confirmTitle") : buttons.find(([k]) => k === mode)?.[1] ?? ""}
      >
      {pending ? (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-ink">{t("confirmBody")}</p>
          <p className="rounded-md bg-surface-sunken px-3 py-2 text-sm text-ink-muted">{pending.reason}</p>
          {withdrawing.failure ? <Alert>{withdrawing.failure}</Alert> : null}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" disabled={withdrawing.busy} onClick={() => { setPending(null); withdrawing.reset(); }}>{common("back")}</Button>
            <Button
              type="button"
              variant="danger"
              disabled={withdrawing.busy}
              onClick={() => void withdrawing.run(
                () => api.post(`documents/${id}/withdraw`, { reason: pending.reason, twoFactorCode: pending.code }),
                t("done.withdraw"),
                () => { setMode(null); setPending(null); router.refresh(); },
              )}
            >
              {withdrawing.busy ? common("loading") : t("confirmWithdraw")}
            </Button>
          </div>
        </div>
      ) : null}

      {mode && !pending ? (
        <form
          onSubmit={form.handle(async (values) => {
            if (mode === "withdraw") {
              // Nothing is sent yet: the person reads the consequence once more, and that dialog sends it.
              setPending({ reason: values.reason, code: values.code });
              return null;
            }
            return approve(values.code);
          }, () => { if (mode === "approve") approved(); })}
          className="flex flex-col gap-4"
          noValidate
        >
          {mode === "withdraw" ? <Alert>{t("withdrawNotice")}</Alert> : null}
          {mode === "withdraw" ? <Field label={t("reason")} required hint={t("reasonHint")} {...form.field("reason")} /> : null}
          <Field label={t("code")} required inputMode="numeric" autoComplete="one-time-code" hint={t("codeHint")} {...form.field("code")} />
          {mode === "approve" ? passkey.failure : null}
          <FormFooter
            form={{ ...form, busy: form.busy || passkey.busy }}
            className="flex flex-wrap justify-end gap-3"
            submit={mode === "withdraw" ? t("withdraw") : buttons.find(([k]) => k === mode)?.[1]}
            variant={mode === "withdraw" ? "danger" : "primary"}
            cancel={{ label: common("cancel"), onClick: () => setMode(null) }}
          >
            {mode === "approve" ? passkey.button : null}
          </FormFooter>
        </form>
      ) : null}
      </Dialog>
    </div>
  );
}
