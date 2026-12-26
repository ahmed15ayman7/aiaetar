"use client";

import { Check, Mail, MessageCircle, PhoneCall } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

import { useAction } from "@/components/form";
import { Button } from "@/components/ui";
import { api } from "@/lib/api";
import { whatsappNumber } from "@/lib/format";

import { STATUSES, type Status } from "./types";

function useStatus(id: string) {
  const t = useTranslations("registrations");
  const router = useRouter();
  const action = useAction();
  const set = (status: Status) =>
    void action.run(() => api.put(`registrations/${id}/status`, { status }), t("statusChanged", { status: t(`status.${status}`) }), () => router.refresh());
  return { busy: action.busy, set };
}

// Writing to the applicant from the list or from the request.
export function ContactLinks({ email, phone }: { email: string; phone: string }) {
  const t = useTranslations("contactMessages");
  const number = whatsappNumber(phone);
  return (
    <>
      {number ? (
        <a className="ai-tbtn" href={`https://wa.me/${number}`} target="_blank" rel="noreferrer" aria-label={t("whatsapp")} title={t("whatsapp")}>
          <MessageCircle className="ai-icon" aria-hidden />
        </a>
      ) : null}
      <a className="ai-tbtn" href={`mailto:${encodeURIComponent(email)}`} aria-label={t("replyEmail")} title={t("replyEmail")}>
        <Mail className="ai-icon" aria-hidden />
      </a>
    </>
  );
}

export function RowActions({ id, email, phone, status }: { id: string; email: string; phone: string; status: Status }) {
  const t = useTranslations("registrations");
  const { busy, set } = useStatus(id);
  const button = (to: Status, label: string, icon: React.ReactNode) => (
    <button type="button" className="ai-tbtn" disabled={busy} aria-label={label} title={label} onClick={() => set(to)}>{icon}</button>
  );
  return (
    <span className="flex gap-2">
      <ContactLinks email={email} phone={phone} />
      {status === "New" ? button("Contacted", t("markContacted"), <PhoneCall className="ai-icon" aria-hidden />) : null}
      {status !== "Accepted" ? button("Accepted", t("accept"), <Check className="ai-icon" aria-hidden />) : null}
    </span>
  );
}

export function StatusButtons({ id, status }: { id: string; status: Status }) {
  const t = useTranslations("registrations");
  const { busy, set } = useStatus(id);
  return (
    <div className="ai-row" style={{ flexWrap: "wrap" }}>
      {STATUSES.filter((s) => s !== status).map((s) => (
        <Button key={s} variant={s === "Accepted" ? "primary" : "outline"} disabled={busy} onClick={() => set(s)}>{t(`status.${s}`)}</Button>
      ))}
    </div>
  );
}
