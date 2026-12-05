"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Alert, Button, Field } from "@/components/ui";
import { api } from "@/lib/api";

type Mode = "submit" | "approve" | "renew" | "suspend" | "reinstate" | "withdraw" | "removal-confirmed";

// The buttons the badge's state and the reader's permissions allow, and the one form each opens. The backend
// re-checks every rule: the second factor, the preparer never approving their own badge, and the eight conditions.
export function BadgeActions({ id, status, complete, removalConfirmed, can }: {
  id: string;
  status: string;
  complete: number;
  removalConfirmed: boolean;
  can: { draft: boolean; approve: boolean };
}) {
  const t = useTranslations("badge.action");
  const common = useTranslations("common");
  const router = useRouter();
  const [mode, setMode] = useState<Mode | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(path: string, body?: unknown) {
    setBusy(true);
    setError(null);
    const result = await api.post(`badges/${id}/${path}`, body);
    setBusy(false);
    if (!result.success) return setError(Object.values(result.errors ?? {}).flat()[0] ?? result.message ?? common("error"));
    setMode(null);
    router.refresh();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    if (mode === "suspend" || mode === "withdraw") void send(mode, { reason: form.reason, twoFactorCode: form.code });
    else if (mode === "approve" || mode === "renew" || mode === "reinstate") void send(mode, { twoFactorCode: form.code });
  }

  const buttons: (readonly [Mode, string, "primary" | "outline" | "danger", boolean])[] = [
    ...(can.draft && status === "Draft" ? [["submit", t("submit"), "primary", complete < 8] as const] : []),
    ...(can.approve && status === "PendingApproval" ? [["approve", t("approve"), "primary", false] as const] : []),
    ...(can.approve && status === "Issued" ? [["renew", t("renew"), "outline", false] as const, ["suspend", t("suspend"), "outline", false] as const] : []),
    ...(can.approve && status === "Suspended" ? [["reinstate", t("reinstate"), "outline", false] as const] : []),
    ...(can.approve && (status === "Issued" || status === "Suspended") ? [["withdraw", t("withdraw"), "danger", false] as const] : []),
    ...(can.approve && status === "Withdrawn" && !removalConfirmed ? [["removal-confirmed", t("removalConfirmed"), "outline", false] as const] : []),
  ];
  if (buttons.length === 0) return null;

  const code = <Field name="code" label={t("code")} required inputMode="numeric" autoComplete="one-time-code" maxLength={8} />;

  return (
    <div className="flex w-full flex-col items-end gap-3 sm:w-auto">
      <div className="flex flex-wrap justify-end gap-3">
        {buttons.map(([key, label, variant, disabled]) => (
          <Button
            key={key}
            variant={variant}
            disabled={busy || disabled}
            title={disabled ? t("needConditions") : undefined}
            aria-expanded={key === "submit" || key === "removal-confirmed" ? undefined : mode === key}
            onClick={() => {
              if (key === "submit" || key === "removal-confirmed") void send(key);
              else { setMode(key); setError(null); }
            }}
          >
            {label}
          </Button>
        ))}
      </div>
      {error && !mode ? <Alert>{error}</Alert> : null}

      {mode ? (
        <form onSubmit={submit} className="flex w-full max-w-xl flex-col gap-4 rounded-lg border border-line bg-surface p-5 shadow-card">
          <h2 className="text-lg font-bold text-heading">{buttons.find(([k]) => k === mode)?.[1]}</h2>
          {mode === "withdraw" ? <Alert>{t("withdrawNotice")}</Alert> : mode === "suspend" ? <Alert tone="warning">{t("suspendNotice")}</Alert> : null}
          {mode === "renew" ? <p className="text-sm text-ink-muted">{t("renewNotice")}</p> : null}
          {mode === "suspend" || mode === "withdraw" ? <Field name="reason" label={t("reason")} hint={t("reasonHint")} required maxLength={500} /> : null}
          {code}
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
