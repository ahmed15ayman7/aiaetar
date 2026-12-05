"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Alert, Button } from "@/components/ui";
import { api } from "@/lib/api";

// Retire, never delete: the row stays because issued documents point at it, and a retired facility takes no new
// certificate or badge. The backend refuses a second retirement (Facilities.AlreadyInactive).
export function FacilityActions({ id }: { id: string }) {
  const t = useTranslations("facility");
  const common = useTranslations("common");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function retire() {
    setBusy(true);
    setError(null);
    const result = await api.post(`facilities/${id}/deactivate`);
    setBusy(false);
    if (!result.success) return setError(result.message ?? common("error"));
    setOpen(false);
    router.refresh();
  }

  return (
    <div className="flex flex-col items-end gap-3">
      <Button variant="danger" aria-expanded={open} onClick={() => { setOpen(!open); setError(null); }}>{t("retire")}</Button>
      {open ? (
        <div className="flex w-full max-w-md flex-col gap-3 rounded-lg border border-line bg-surface p-4 shadow-card">
          <p className="text-sm text-ink-muted">{t("retireNotice")}</p>
          {error ? <Alert>{error}</Alert> : null}
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setOpen(false)}>{common("cancel")}</Button>
            <Button variant="danger" disabled={busy} onClick={retire}>{busy ? common("loading") : t("retireConfirm")}</Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
