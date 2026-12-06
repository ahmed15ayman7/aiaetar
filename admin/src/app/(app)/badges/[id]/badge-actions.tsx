"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { FormFooter, useAction, useForm, type Values } from "@/components/form";
import { Alert, Button, Field } from "@/components/ui";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";

type Mode = "approve" | "renew" | "suspend" | "reinstate" | "withdraw";
type Direct = "submit" | "removal-confirmed";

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
  // Sending a draft on and confirming a removal ask for nothing, so they are buttons rather than forms.
  const acting = useAction();

  // BadgeValidators: the code and the reason are the fields the API can refuse.
  function check(values: Values): Record<string, rules.RuleError> {
    if (mode === "suspend" || mode === "withdraw") {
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

  const buttons: (readonly [Mode | Direct, string, "primary" | "outline" | "danger", boolean])[] = [
    ...(can.draft && status === "Draft" ? [["submit", t("submit"), "primary", complete < 8] as const] : []),
    ...(can.approve && status === "PendingApproval" ? [["approve", t("approve"), "primary", false] as const] : []),
    ...(can.approve && status === "Issued" ? [["renew", t("renew"), "outline", false] as const, ["suspend", t("suspend"), "outline", false] as const] : []),
    ...(can.approve && status === "Suspended" ? [["reinstate", t("reinstate"), "outline", false] as const] : []),
    ...(can.approve && (status === "Issued" || status === "Suspended") ? [["withdraw", t("withdraw"), "danger", false] as const] : []),
    ...(can.approve && status === "Withdrawn" && !removalConfirmed ? [["removal-confirmed", t("removalConfirmed"), "outline", false] as const] : []),
  ];
  if (buttons.length === 0) return null;

  const direct = (key: Direct) => () =>
    void acting.run(() => api.post(`badges/${id}/${key}`), t(`done.${key}`), () => router.refresh());

  return (
    <div className="flex w-full flex-col items-end gap-3 sm:w-auto">
      <div className="flex flex-wrap justify-end gap-3">
        {buttons.map(([key, label, variant, disabled]) =>
          key === "submit" || key === "removal-confirmed" ? (
            <Button
              key={key}
              variant={variant}
              disabled={acting.busy || disabled}
              title={disabled ? t("needConditions") : undefined}
              onClick={direct(key)}
            >
              {acting.busy ? common("loading") : label}
            </Button>
          ) : (
            <Button
              key={key}
              variant={variant}
              disabled={form.busy || disabled}
              title={disabled ? t("needConditions") : undefined}
              aria-expanded={mode === key}
              onClick={() => { setMode(key); form.reset(); }}
            >
              {label}
            </Button>
          ),
        )}
      </div>
      {acting.failure && !mode ? <Alert>{acting.failure}</Alert> : null}

      {mode ? (
        <form
          onSubmit={form.handle(async (values) => {
            if (mode === "suspend" || mode === "withdraw") return api.post(`badges/${id}/${mode}`, { reason: values.reason, twoFactorCode: values.code });
            return api.post(`badges/${id}/${mode}`, { twoFactorCode: values.code });
          }, () => { setMode(null); router.refresh(); })}
          className="flex w-full max-w-xl flex-col gap-4 rounded-lg border border-line bg-surface p-5 shadow-card"
          noValidate
        >
          <h2 className="text-lg font-bold text-heading">{buttons.find(([k]) => k === mode)?.[1]}</h2>
          {mode === "withdraw" ? <Alert>{t("withdrawNotice")}</Alert> : mode === "suspend" ? <Alert tone="warning">{t("suspendNotice")}</Alert> : null}
          {mode === "renew" ? <p className="text-sm text-ink-muted">{t("renewNotice")}</p> : null}
          {mode === "suspend" || mode === "withdraw" ? (
            <Field label={t("reason")} hint={t("reasonHint")} required {...form.field("reason")} />
          ) : null}
          <Field label={t("code")} required inputMode="numeric" autoComplete="one-time-code" hint={t("codeHint")} {...form.field("code")} />
          <FormFooter
            form={form}
            submit={buttons.find(([k]) => k === mode)?.[1]}
            variant={mode === "withdraw" ? "danger" : "primary"}
            cancel={{ label: common("cancel"), onClick: () => setMode(null) }}
          />
        </form>
      ) : null}
    </div>
  );
}
