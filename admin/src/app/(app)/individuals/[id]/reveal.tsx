"use client";

import { Eye } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { api } from "@/lib/api";

// Show the full national ID and phone for this page view. Every reveal is audited by the backend.
export function Reveal({ id, masked, field }: { id: string; masked: string; field: "idNumber" | "phone" }) {
  const t = useTranslations("people");
  const [value, setValue] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  async function show() {
    const r = await api.post<{ idNumber: string; phone?: string | null }>(`people/${id}/reveal`);
    if (r.success && r.data) setValue(r.data[field] ?? "—");
    else setFailed(true);
  }
  return (
    <span className="ai-row" style={{ gap: 8, flexWrap: "nowrap" }}>
      <bdi className="ai-mono" dir="ltr">{value ?? masked}</bdi>
      {value || failed ? null : (
        <button type="button" className="ai-link-btn" style={{ display: "inline-flex", alignItems: "center", gap: 4 }} onClick={() => void show()} title={t("revealNotice")}>
          <Eye size={14} aria-hidden /> {t("reveal")}
        </button>
      )}
    </span>
  );
}
