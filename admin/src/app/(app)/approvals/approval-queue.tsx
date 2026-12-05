"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Alert, Button, Card, Field, StatusBadge } from "@/components/ui";
import { api } from "@/lib/api";

export type QueueRow = {
  id: string; serial?: string | null; templateCode: string; templateName: string; holderName: string;
  currentVersion: number; hasPendingVersion: boolean; warnings: string[]; submittedAt?: string | null;
};
type Preview = { approvedCount: number; skippedCount: number; templates: string[]; items: { certificateId: string; outcome: string; reasonCode?: string | null }[] };

export function ApprovalQueue({ rows }: { rows: QueueRow[] }) {
  const t = useTranslations("approvals");
  const list = useTranslations("certificates");
  const action = useTranslations("certificate.action");
  const common = useTranslations("common");
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const warning = (code: string) => (t.has(`warnings.${code}`) ? t(`warnings.${code}`) : code);

  function toggle(id: string, on: boolean) {
    setSelected((s) => (on ? [...s, id] : s.filter((x) => x !== id)));
    setPreview(null);
  }

  async function review() {
    setBusy(true);
    setError(null);
    setDone(null);
    const result = await api.post<Preview>("certificates/bulk-approve/preview", { certificateIds: selected });
    setBusy(false);
    if (result.data) setPreview(result.data);
    else setError(result.message ?? common("error"));
  }

  async function approve(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get("code"));
    setBusy(true);
    setError(null);
    const result = await api.post<Preview>("certificates/bulk-approve", { certificateIds: selected, twoFactorCode: code });
    setBusy(false);
    if (!result.data) return setError(Object.values(result.errors ?? {}).flat()[0] ?? result.message ?? common("error"));
    setDone(t("done", { approved: result.data.approvedCount, skipped: result.data.skippedCount }));
    setSelected([]);
    setPreview(null);
    router.refresh();
  }

  if (rows.length === 0) return <Card>{done ? <Alert tone="success">{done}</Alert> : <p className="text-ink-muted">{t("empty")}</p>}</Card>;
  const skipped = preview?.items.filter((x) => x.outcome === "Skipped") ?? [];

  return (
    <Card title={t("documents")}>
      <div className="flex flex-col gap-4">
        {done ? <Alert tone="success">{done}</Alert> : null}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-ink-muted">
              <tr>
                <th className="w-8 px-2 py-2">
                  <input
                    type="checkbox"
                    aria-label={t("selectAll")}
                    checked={selected.length === rows.length}
                    onChange={(e) => { setSelected(e.target.checked ? rows.map((r) => r.id) : []); setPreview(null); }}
                  />
                </th>
                {[list("serial"), list("holder"), list("type"), t("kind"), t("warning"), t("since")].map((h) => (
                  <th key={h} className="whitespace-nowrap px-2 py-2 text-start font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-line align-top">
                  <td className="px-2 py-2">
                    <input type="checkbox" aria-label={t("select", { name: r.holderName })} checked={selected.includes(r.id)} onChange={(e) => toggle(r.id, e.target.checked)} />
                  </td>
                  <td className="whitespace-nowrap px-2 py-2 font-mono" dir="ltr">{r.serial ?? "—"}</td>
                  <td className="max-w-64 truncate px-2 py-2">
                    <Link href={`/certificates/${r.id}`} title={r.holderName} className="font-semibold text-accent-ink hover:underline">{r.holderName}</Link>
                  </td>
                  <td className="px-2 py-2"><span className="whitespace-nowrap font-mono">{r.templateCode}</span> · {r.templateName}</td>
                  <td className="whitespace-nowrap px-2 py-2">{r.hasPendingVersion && r.serial ? t("correction", { version: r.currentVersion + 1 }) : t("newIssue")}</td>
                  <td className="px-2 py-2">
                    {r.warnings.length ? r.warnings.map((w) => <StatusBadge key={w} status="Suspended" label={warning(w)} />) : <span className="text-ink-muted">—</span>}
                  </td>
                  <td className="whitespace-nowrap px-2 py-2 font-mono">{r.submittedAt?.slice(0, 10) ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {error ? <Alert>{error}</Alert> : null}
        {preview ? (
          <form onSubmit={approve} className="flex max-w-xl flex-col gap-3 self-end rounded-lg border border-line p-5">
            <h2 className="text-lg font-bold text-heading">{t("review")}</h2>
            <Alert tone="info">{t("willApprove", { count: preview.approvedCount, templates: preview.templates.join("، ") })}</Alert>
            {skipped.length ? (
              <div className="text-sm text-ink">
                <p>{t("skipped", { count: skipped.length })}</p>
                <ul className="mt-1 list-disc ps-5">
                  {skipped.map((x) => {
                    const row = rows.find((r) => r.id === x.certificateId);
                    return <li key={x.certificateId}><Link href={`/certificates/${x.certificateId}`} className="text-accent-ink hover:underline">{row?.holderName ?? x.certificateId}</Link></li>;
                  })}
                </ul>
              </div>
            ) : null}
            {preview.approvedCount > 0 ? (
              <>
                <Field name="code" label={action("code")} required inputMode="numeric" autoComplete="one-time-code" maxLength={8} />
                <div className="flex justify-end gap-3">
                  <Button type="button" variant="outline" onClick={() => setPreview(null)}>{common("cancel")}</Button>
                  <Button type="submit" disabled={busy}>{busy ? common("loading") : t("approve", { count: preview.approvedCount })}</Button>
                </div>
              </>
            ) : null}
          </form>
        ) : (
          <div className="flex justify-end">
            <Button onClick={review} disabled={busy || selected.length === 0}>{t("approveSelected", { count: selected.length })}</Button>
          </div>
        )}
      </div>
    </Card>
  );
}
