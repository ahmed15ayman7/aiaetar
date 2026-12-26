"use client";

import { Download } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { FormFooter, useForm, type Values } from "@/components/form";
import { Button, Field } from "@/components/ui";
import { firstError } from "@/lib/form-errors";
import * as rules from "@/lib/rules";

// A register as Excel with the filters on screen. Exporting asks for a fresh 2FA code and lands in the audit log.
export function ExportButton({ endpoint, filters, label, note, done }: { endpoint: string; filters: Record<string, string | undefined>; label?: string; note?: string; done?: string }) {
  const t = useTranslations("certificates.export");
  const code = useTranslations("certificate.action");
  const common = useTranslations("common");
  const [open, setOpen] = useState(false);

  // ExportCertificatesDtoValidator wants the six-digit code, so the form asks for that shape before the file is
  // requested. The response is a file, not JSON, so the failure path is written out here.
  const check = (values: Values): Record<string, rules.RuleError> => ({ code: rules.twoFactorCode(values.code) });
  const form = useForm<unknown>({ fields: ["twoFactorCode"], toField: { twoFactorCode: "code" }, check, success: done ?? t("done") });

  return (
    <div className="flex flex-col items-end gap-3">
      <Button variant="outline" aria-expanded={open} onClick={() => { setOpen(!open); form.reset(); }}>
        <Download size={16} aria-hidden />
        {label ?? t("open")}
      </Button>
      {open ? (
        <form
          noValidate
          className="flex w-full max-w-sm flex-col gap-3 rounded-lg border border-line bg-surface p-4 shadow-card"
          onSubmit={form.handle(async (values) => {
            const response = await fetch(`/api/backend/${endpoint}`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ...filters, twoFactorCode: values.code }),
            }).catch(() => null);
            if (!response?.ok || !response.headers.get("content-type")?.includes("spreadsheet")) {
              const body = await response?.json().catch(() => null);
              return {
                success: false,
                statusCode: response?.status ?? 0,
                message: firstError({ success: false, statusCode: 0, ...body }, common("error")),
                errors: (body?.errors ?? null) as Record<string, string[]> | null,
              };
            }
            const link = document.createElement("a");
            link.href = URL.createObjectURL(await response.blob());
            link.download = /filename="?([^";]+)/.exec(response.headers.get("content-disposition") ?? "")?.[1] ?? "export.xlsx";
            link.click();
            URL.revokeObjectURL(link.href);
            setOpen(false);
            return { success: true, statusCode: response.status };
          })}
        >
          <p className="text-sm text-ink-muted">{note ?? t("note")}</p>
          <Field label={code("code")} required inputMode="numeric" autoComplete="one-time-code" autoFocus
            hint={t("codeHint")} {...form.field("code")} />
          <FormFooter form={form} submit={t("run")} className="flex justify-end gap-3" />
        </form>
      ) : null}
    </div>
  );
}
