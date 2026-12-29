"use client";

import { KeyRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { useAction } from "@/components/form";
import { Alert, Button } from "@/components/ui";
import { api, type ApiResult } from "@/lib/api";
import { cancelled, getPasskey, passkeysSupported } from "@/lib/passkey";

// The other way past a "confirm with your code" form: a passkey, when this account has one. The API answers it with a
// single-use code, which `run` sends where the typed one would go. No button while there is no passkey to offer;
// the account is asked for its passkeys once the form is `open`.
export function usePasskeyButton({ open, run, success, onSuccess, disabled }: {
  open: boolean;
  run: (twoFactorCode: string) => Promise<ApiResult<unknown>>;
  success: string;
  onSuccess?: () => void;
  disabled: boolean;
}) {
  const t = useTranslations("certificates.export");
  const [has, setHas] = useState(false);
  const action = useAction();
  useEffect(() => {
    if (open && passkeysSupported()) void api.get<unknown[]>("auth/passkeys").then((r) => setHas(!!r.data?.length));
  }, [open]);

  async function confirm(): Promise<ApiResult<unknown>> {
    const options = await api.post<{ requestId: string; options: string }>("auth/login/passkey/options", {});
    if (!options.success || !options.data) return options;
    let credential: string;
    try {
      credential = await getPasskey(options.data.options);
    } catch (error) {
      return { success: false, statusCode: 0, message: cancelled(error) ? t("passkeyCancelled") : t("passkeyFailed") };
    }
    const verified = await api.post<{ code: string }>("auth/step-up/passkey", { requestId: options.data.requestId, credential });
    return verified.success && verified.data ? run(verified.data.code) : verified;
  }

  return {
    busy: action.busy,
    reset: action.reset,
    failure: action.failure ? <Alert>{action.failure}</Alert> : null,
    button: has ? (
      <Button type="button" variant="outline" disabled={disabled || action.busy} onClick={() => void action.run(confirm, success, onSuccess)}>
        <KeyRound size={16} aria-hidden />{t("passkey")}
      </Button>
    ) : null,
  };
}
