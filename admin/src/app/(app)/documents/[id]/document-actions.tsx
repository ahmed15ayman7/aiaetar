"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { useToast } from "@/components/ui/toast";
import { Alert, Button, Field } from "@/components/ui";
import { api } from "@/lib/api";
import { errorsFor, firstError, focusFirst } from "@/lib/form-errors";
import * as rules from "@/lib/rules";

type Mode = "submit" | "approve" | "withdraw";

// Submit, approve (second factor, never the preparer) or withdraw with a reason. The backend re-checks the state,
// the permission and the second factor; this only hides what cannot succeed.
export function DocumentActions({ id, status, can }: { id: string; status: string; can: { draft: boolean; approve: boolean } }) {
  const t = useTranslations("document.action");
  const common = useTranslations("common");
  const v = useTranslations("validation");
  const toast = useToast();
  const router = useRouter();
  const [mode, setMode] = useState<Mode | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  // Withdrawing cannot be undone, so the form asks once more before it sends.
  const [pending, setPending] = useState<{ reason: string; code: string } | null>(null);

  async function send(path: string, body?: unknown) {
    setBusy(true);
    setError(null);
    const result = await api.post(`documents/${id}/${path}`, body);
    setBusy(false);
    if (!result.success) {
      // DocumentValidators: the code and the reason are the two fields the API can refuse.
      const mapped = errorsFor(result, ["twoFactorCode", "reason"]);
      const placed: Record<string, string> = {};
      if (mapped.twoFactorCode) placed.code = mapped.twoFactorCode;
      if (mapped.reason) placed.reason = mapped.reason;
      setErrors(placed);
      if (Object.keys(placed).length) focusFirst(placed);
      else setError(firstError(result, common("error")));
      toast(firstError(result, common("error")), "error");
      return;
    }
    setMode(null);
    setPending(null);
    toast(t(`done.${path === "submit" ? "submit" : path}`));
    router.refresh();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    const found: Record<string, string> = {};
    const put = (field: string, rule: rules.RuleError) => {
      if (rule) found[field] = v(rule.key, rule.values);
    };
    if (mode === "withdraw") put("reason", rules.first(rules.required(form.reason), rules.maxLength(form.reason, 500)));
    if (mode !== "submit") put("code", rules.twoFactorCode(form.code));
    setErrors(found);
    if (Object.keys(found).length) {
      focusFirst(found);
      toast(v("checkFields"), "error");
      return;
    }
    if (mode === "withdraw") setPending({ reason: form.reason, code: form.code });
    else if (mode === "approve") void send("approve", { twoFactorCode: form.code });
  }

  const buttons: (readonly [Mode, string, "primary" | "outline" | "danger"])[] = [
    ...(can.draft && status === "Draft" ? [["submit", t("submit"), "primary"] as const] : []),
    ...(can.approve && status === "PendingApproval" ? [["approve", t("approve"), "primary"] as const] : []),
    ...(can.approve && status === "Issued" ? [["withdraw", t("withdraw"), "danger"] as const] : []),
  ];
  if (buttons.length === 0) return null;

  return (
    <div className="flex w-full flex-col items-end gap-3 sm:w-auto">
      <div className="flex flex-wrap justify-end gap-3">
        {buttons.map(([key, label, variant]) => (
          <Button key={key} variant={variant} disabled={busy} aria-expanded={key === "submit" ? undefined : mode === key}
            onClick={() => (key === "submit" ? void send("submit") : (setMode(key), setError(null), setErrors({})))}>
            {label}
          </Button>
        ))}
      </div>
      {error && !mode ? <Alert>{error}</Alert> : null}
      {pending ? (
        <div role="alertdialog" aria-labelledby="confirm-withdraw" className="flex w-full max-w-xl flex-col gap-4 rounded-lg border border-revoked bg-surface p-5 shadow-card">
          <h2 id="confirm-withdraw" className="text-lg font-bold text-heading">{t("confirmTitle")}</h2>
          <p className="text-sm text-ink">{t("confirmBody")}</p>
          <p className="rounded-md bg-surface-sunken px-3 py-2 text-sm text-ink-muted">{pending.reason}</p>
          {error ? <Alert>{error}</Alert> : null}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" disabled={busy} onClick={() => { setPending(null); setError(null); }}>{common("back")}</Button>
            <Button type="button" variant="danger" disabled={busy} onClick={() => void send("withdraw", { reason: pending.reason, twoFactorCode: pending.code })}>
              {busy ? common("loading") : t("confirmWithdraw")}
            </Button>
          </div>
        </div>
      ) : null}
      {mode && !pending ? (
        <form onSubmit={submit} className="flex w-full max-w-xl flex-col gap-4 rounded-lg border border-line bg-surface p-5 shadow-card" noValidate>
          <h2 className="text-lg font-bold text-heading">{buttons.find(([k]) => k === mode)?.[1]}</h2>
          {mode === "withdraw" ? <Alert>{t("withdrawNotice")}</Alert> : null}
          {mode === "withdraw" ? <Field name="reason" label={t("reason")} required hint={t("reasonHint")} error={errors.reason} /> : null}
          {mode === "submit" ? null : (
            <Field name="code" label={t("code")} required inputMode="numeric" autoComplete="one-time-code"
              hint={t("codeHint")} error={errors.code} />
          )}
          {error ? <Alert>{error}</Alert> : null}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setMode(null)}>{common("cancel")}</Button>
            <Button type="submit" variant={mode === "withdraw" ? "danger" : "primary"} disabled={busy}>
              {busy ? common("loading") : buttons.find(([k]) => k === mode)?.[1]}
            </Button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
