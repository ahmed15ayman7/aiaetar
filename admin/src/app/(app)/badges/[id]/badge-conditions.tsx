"use client";

import { Check, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { Alert, Button } from "@/components/ui";
import { api } from "@/lib/api";
import { day } from "@/lib/format";

export type Condition = { position: number; title: string; attachmentFileId?: string | null; completedAt?: string | null; isComplete: boolean };

// The eight conditions of the guide, each with its own evidence. A draft takes evidence; nothing else does, and the
// backend refuses a submission while any condition is still missing.
export function BadgeConditions({ badgeId, conditions, editable }: { badgeId: string; conditions: Condition[]; editable: boolean }) {
  const t = useTranslations("badge.conditions");
  const common = useTranslations("common");
  const router = useRouter();
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputs = useRef<Record<number, HTMLInputElement | null>>({});

  async function upload(position: number, file: File) {
    setBusy(position);
    setError(null);
    const form = new FormData();
    form.append("file", file);
    const stored = await api.upload<{ id: string }>("badges/files", form);
    if (!stored.success || !stored.data) {
      setBusy(null);
      return setError(stored.message ?? common("error"));
    }
    const saved = await api.post(`badges/${badgeId}/conditions/${position}`, { fileId: stored.data.id });
    setBusy(null);
    if (!saved.success) return setError(Object.values(saved.errors ?? {}).flat()[0] ?? saved.message ?? common("error"));
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      <ol className="flex flex-col divide-y divide-line">
        {conditions.map((c) => (
          <li key={c.position} className="flex flex-wrap items-start justify-between gap-3 py-3">
            <div className="flex min-w-0 items-start gap-3">
              <span
                aria-hidden
                className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-[13px] font-bold ${c.isComplete ? "bg-valid-bg text-valid" : "bg-surface-sunken text-ink-muted"}`}
              >
                {c.isComplete ? <Check size={14} /> : c.position}
              </span>
              <div className="min-w-0">
                <p className="text-sm text-ink">{c.title}</p>
                {c.isComplete && c.attachmentFileId ? (
                  <a href={`/api/backend/files/${c.attachmentFileId}`} target="_blank" rel="noreferrer" className="text-[13px] text-accent-ink hover:underline">
                    {t("evidence", { date: day(c.completedAt) })}
                  </a>
                ) : (
                  <p className="text-[13px] text-ink-muted">{t("missing")}</p>
                )}
              </div>
            </div>
            {editable ? (
              <>
                <input
                  ref={(el) => { inputs.current[c.position] = el; }}
                  type="file"
                  className="sr-only"
                  aria-label={t("upload", { position: c.position })}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void upload(c.position, file);
                    e.target.value = "";
                  }}
                />
                <Button type="button" variant="outline" disabled={busy !== null} onClick={() => inputs.current[c.position]?.click()}>
                  <Upload size={16} aria-hidden />
                  {busy === c.position ? common("loading") : c.isComplete ? t("replace") : t("attach")}
                </Button>
              </>
            ) : null}
          </li>
        ))}
      </ol>
      {error ? <Alert>{error}</Alert> : null}
      {editable ? <p className="text-[13px] text-ink-muted">{t("note")}</p> : null}
    </div>
  );
}
