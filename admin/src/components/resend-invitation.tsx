"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api";

// Sends a fresh 48-hour invitation to someone who has not chosen a password yet.
export function ResendInvitation({ id }: { id: string }) {
  const t = useTranslations("users");
  const common = useTranslations("common");
  const toast = useToast();
  const [state, setState] = useState<"idle" | "busy" | "sent" | "failed">("idle");

  async function resend() {
    setState("busy");
    const result = await api.post(`users/${id}/invitation`);
    toast(result.success ? "sent" : "failed");
  }

  if (state === "sent") return <span className="text-[13px] text-accent-ink">{t("resent")}</span>;
  if (state === "failed") return <span className="text-[13px] text-revoked">{t("resendFailed")}</span>;

  return (
    <button type="button" onClick={resend} disabled={state === "busy"} className="text-[13px] text-accent-ink underline disabled:opacity-60">
      {state === "busy" ? common("loading") : t("resend")}
    </button>
  );
}
