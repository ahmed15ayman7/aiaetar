"use client";

import { useTranslations } from "next-intl";

import { useAction } from "@/components/form";
import { api } from "@/lib/api";

// Sends a fresh 48-hour invitation to someone who has not chosen a password yet.
export function ResendInvitation({ id }: { id: string }) {
  const t = useTranslations("users");
  const common = useTranslations("common");
  const action = useAction();

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={() => void action.run(() => api.post(`users/${id}/invitation`), t("resent"), undefined, t("resendFailed"))}
        disabled={action.busy}
        className="text-[13px] text-accent-ink underline disabled:opacity-60"
      >
        {action.busy ? common("loading") : t("resend")}
      </button>
      {action.failure ? <span className="text-[13px] text-revoked">{action.failure}</span> : null}
    </span>
  );
}
