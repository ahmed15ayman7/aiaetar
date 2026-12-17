"use client";

import { useTranslations } from "next-intl";

import { useAction } from "@/components/form";
import { api } from "@/lib/api";

// Puts a failed message back in the outbox: the next send cycle tries it again with the counter reset.
export function RetryEmail({ id }: { id: string }) {
  const t = useTranslations("emails");
  const common = useTranslations("common");
  const action = useAction();

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={() => void action.run(() => api.post(`notifications/emails/${id}/retry`), t("queued"), undefined, t("retryFailed"))}
        disabled={action.busy}
        className="whitespace-nowrap text-[13px] text-accent-ink underline disabled:opacity-60"
      >
        {action.busy ? common("loading") : t("retry")}
      </button>
      {action.failure ? <span className="text-[13px] text-revoked">{action.failure}</span> : null}
    </span>
  );
}
