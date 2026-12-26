"use client";

import { Check, Mail, MessageCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

import { useAction } from "@/components/form";
import { api } from "@/lib/api";
import { whatsappNumber } from "@/lib/format";

// Answering a message without opening it: WhatsApp, email, and marking it handled (a refusal shows as a toast).
export function QuickActions({ id, email, phone, status }: { id: string; email: string; phone: string; status: string }) {
  const t = useTranslations("contactMessages");
  const router = useRouter();
  const action = useAction();
  const number = whatsappNumber(phone);

  return (
    <span className="flex gap-2">
      {number ? (
        <a className="ai-tbtn" href={`https://wa.me/${number}`} target="_blank" rel="noreferrer" aria-label={t("whatsapp")} title={t("whatsapp")}>
          <MessageCircle className="ai-icon" aria-hidden />
        </a>
      ) : null}
      <a className="ai-tbtn" href={`mailto:${encodeURIComponent(email)}`} aria-label={t("replyEmail")} title={t("replyEmail")}>
        <Mail className="ai-icon" aria-hidden />
      </a>
      {status === "New" ? (
        <button type="button" className="ai-tbtn" disabled={action.busy} aria-label={t("markHandled")} title={t("markHandled")}
          onClick={() => void action.run(() => api.post(`contact-messages/${id}/handled`, {}), t("handled"), () => router.refresh(), t("markFailed"))}>
          <Check className="ai-icon" aria-hidden />
        </button>
      ) : null}
    </span>
  );
}
