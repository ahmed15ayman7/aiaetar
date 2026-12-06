"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

import { useAction } from "@/components/form";
import { Alert, Button } from "@/components/ui";
import { api } from "@/lib/api";

// A failed render (a missing font, Chromium down) is queued again; the page shows "pending" until it is done.
export function RetryPdf({ id }: { id: string }) {
  const t = useTranslations("certificate");
  const common = useTranslations("common");
  const router = useRouter();
  const action = useAction();

  return (
    <div className="flex flex-col items-start gap-2">
      <Button
        variant="outline"
        disabled={action.busy}
        onClick={() => void action.run(() => api.post(`certificates/${id}/pdf/retry`), t("pdfPending"), () => router.refresh())}
      >
        {action.busy ? common("loading") : t("pdfRetry")}
      </Button>
      {action.failure ? <Alert>{action.failure}</Alert> : null}
    </div>
  );
}
