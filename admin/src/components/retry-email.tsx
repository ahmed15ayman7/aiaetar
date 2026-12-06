"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api";

// Puts a failed message back in the outbox: the next send cycle tries it again with the counter reset.
export function RetryEmail({ id }: { id: string }) {
  const t = useTranslations("emails");
  const common = useTranslations("common");
  const toast = useToast();
  const [state, setState] = useState<"idle" | "busy" | "queued" | "failed">("idle");

  async function retry() {
    setState("busy");
    const result = await api.post(`notifications/emails/${id}/retry`);
    toast(result.success ? "queued" : "failed");
  }

  if (state === "queued") return <span className="text-[13px] text-accent-ink">{t("queued")}</span>;
  if (state === "failed") return <span className="text-[13px] text-revoked">{t("retryFailed")}</span>;

  return (
    <button type="button" onClick={retry} disabled={state === "busy"} className="whitespace-nowrap text-[13px] text-accent-ink underline disabled:opacity-60">
      {state === "busy" ? common("loading") : t("retry")}
    </button>
  );
}
