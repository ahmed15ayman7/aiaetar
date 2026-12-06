"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useAction } from "@/components/form";
import { Alert, Button } from "@/components/ui";
import { api } from "@/lib/api";

// Retire, never delete: the row stays because issued documents point at it, and a retired facility takes no new
// certificate or badge. The backend refuses a second retirement (Facilities.AlreadyInactive).
export function FacilityActions({ id }: { id: string }) {
  const t = useTranslations("facility");
  const common = useTranslations("common");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const action = useAction();

  return (
    <div className="flex flex-col items-end gap-3">
      <Button variant="danger" aria-expanded={open} onClick={() => { setOpen(!open); action.reset(); }}>{t("retire")}</Button>
      {open ? (
        <div className="flex w-full max-w-md flex-col gap-3 rounded-lg border border-line bg-surface p-4 shadow-card">
          <p className="text-sm text-ink-muted">{t("retireNotice")}</p>
          {action.failure ? <Alert>{action.failure}</Alert> : null}
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => { setOpen(false); action.reset(); }}>{common("cancel")}</Button>
            <Button
              variant="danger"
              disabled={action.busy}
              onClick={() => void action.run(() => api.post(`facilities/${id}/deactivate`), t("retired"), () => { setOpen(false); router.refresh(); })}
            >
              {action.busy ? common("loading") : t("retireConfirm")}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
