"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Alert, Button } from "@/components/ui";
import { api } from "@/lib/api";

// A failed render (a missing font, Chromium down) is queued again; the page shows "pending" until it is done.
export function RetryPdf({ id }: { id: string }) {
  const t = useTranslations("certificate");
  const common = useTranslations("common");
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function retry() {
    setBusy(true);
    const result = await api.post(`certificates/${id}/pdf/retry`);
    setBusy(false);
    if (!result.success) return setError(result.message ?? common("error"));
    router.refresh();
  }

  return (
    <div className="stack" style={{ justifyItems: "start", gap: 8 }}>
      <Button variant="outline" disabled={busy} onClick={() => void retry()}>{busy ? common("loading") : t("pdfRetry")}</Button>
      {error ? <Alert>{error}</Alert> : null}
    </div>
  );
}
