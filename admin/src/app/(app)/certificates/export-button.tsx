"use client";

import { Download } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";

import { Alert, Button, Field } from "@/components/ui";

// The register as Excel with the filters on screen. Exporting asks for a fresh 2FA code and lands in the audit log.
export function ExportButton({ filters }: { filters: { status?: string; templateCode?: string; search?: string } }) {
  const t = useTranslations("certificates.export");
  const code = useTranslations("certificate.action");
  const common = useTranslations("common");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const response = await fetch("/api/backend/certificates/export", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...filters, twoFactorCode: new FormData(event.currentTarget).get("code") }),
    }).catch(() => null);
    setBusy(false);
    if (!response?.ok || !response.headers.get("content-type")?.includes("spreadsheet")) {
      const body = await response?.json().catch(() => null);
      return setError(Object.values((body?.errors ?? {}) as Record<string, string[]>).flat()[0] ?? body?.message ?? common("error"));
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(await response.blob());
    link.download = /filename="?([^";]+)/.exec(response.headers.get("content-disposition") ?? "")?.[1] ?? "certificates.xlsx";
    link.click();
    URL.revokeObjectURL(link.href);
    setOpen(false);
  }

  return (
    <div className="flex flex-col items-end gap-3">
      <Button variant="outline" aria-expanded={open} onClick={() => { setOpen(!open); setError(null); }}>
        <Download size={16} aria-hidden />
        {t("open")}
      </Button>
      {open ? (
        <form onSubmit={run} className="flex w-full max-w-sm flex-col gap-3 rounded-lg border border-line bg-surface p-4 shadow-card">
          <p className="text-sm text-ink-muted">{t("note")}</p>
          <Field name="code" label={code("code")} required inputMode="numeric" autoComplete="one-time-code" maxLength={8} autoFocus />
          {error ? <Alert>{error}</Alert> : null}
          <Button type="submit" disabled={busy}>{busy ? common("loading") : t("run")}</Button>
        </form>
      ) : null}
    </div>
  );
}
