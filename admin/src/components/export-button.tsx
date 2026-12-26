"use client";

import { Download, KeyRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Dialog } from "@/components/dialog";
import { FormFooter, useAction, useForm, type Values } from "@/components/form";
import { Alert, Button, Field } from "@/components/ui";
import { api, type ApiResult } from "@/lib/api";
import { firstError } from "@/lib/form-errors";
import { cancelled, getPasskey, passkeysSupported } from "@/lib/passkey";
import * as rules from "@/lib/rules";

// A register as Excel with the filters on screen. Exporting asks for a fresh 2FA code, or a passkey when the account
// has one, and lands in the audit log.
export function ExportButton({ endpoint, filters, label, note, done }: { endpoint: string; filters: Record<string, string | undefined>; label?: string; note?: string; done?: string }) {
  const t = useTranslations("certificates.export");
  const code = useTranslations("certificate.action");
  const common = useTranslations("common");
  const [open, setOpen] = useState(false);
  const [hasPasskey, setHasPasskey] = useState(false);
  const success = done ?? t("done");

  // ExportCertificatesDtoValidator wants the six-digit code, so the form asks for that shape before the file is
  // requested. The response is a file, not JSON, so the failure path is written out here.
  const check = (values: Values): Record<string, rules.RuleError> => ({ code: rules.twoFactorCode(values.code) });
  const form = useForm<unknown>({ fields: ["twoFactorCode"], toField: { twoFactorCode: "code" }, check, success });
  const passkey = useAction();

  function show() {
    form.reset();
    passkey.reset();
    setOpen(true);
    if (passkeysSupported()) void api.get<unknown[]>("auth/passkeys").then((r) => setHasPasskey(!!r.data?.length));
  }

  async function download(twoFactorCode: string): Promise<ApiResult<unknown>> {
    const response = await fetch(`/api/backend/${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...filters, twoFactorCode }),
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
  }

  // The API answers the passkey with a single-use code that goes where the typed one would.
  async function downloadWithPasskey(): Promise<ApiResult<unknown>> {
    const options = await api.post<{ requestId: string; options: string }>("auth/login/passkey/options", {});
    if (!options.success || !options.data) return options;
    let credential: string;
    try {
      credential = await getPasskey(options.data.options);
    } catch (error) {
      return { success: false, statusCode: 0, message: cancelled(error) ? t("passkeyCancelled") : t("passkeyFailed") };
    }
    const verified = await api.post<{ code: string }>("auth/step-up/passkey", { requestId: options.data.requestId, credential });
    return verified.success && verified.data ? download(verified.data.code) : verified;
  }

  const busy = form.busy || passkey.busy;
  return (
    <>
      <Button variant="outline" aria-haspopup="dialog" onClick={show}>
        <Download size={16} aria-hidden />
        {label ?? t("open")}
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} tone="info" title={label ?? t("open")} body={note ?? t("note")}>
        {open ? (
          <form noValidate className="flex flex-col gap-4" onSubmit={form.handle((values) => download(values.code))}>
            <Field label={code("code")} required inputMode="numeric" autoComplete="one-time-code" autoFocus
              hint={t("codeHint")} {...form.field("code")} />
            {passkey.failure ? <Alert>{passkey.failure}</Alert> : null}
            <FormFooter form={{ ...form, busy }} submit={t("run")} className="flex flex-wrap justify-end gap-3"
              cancel={{ label: common("cancel"), onClick: () => setOpen(false) }}>
              {hasPasskey ? (
                <Button type="button" variant="outline" disabled={busy} onClick={() => void passkey.run(downloadWithPasskey, success)}>
                  <KeyRound size={16} aria-hidden />{t("passkey")}
                </Button>
              ) : null}
            </FormFooter>
          </form>
        ) : null}
      </Dialog>
    </>
  );
}
