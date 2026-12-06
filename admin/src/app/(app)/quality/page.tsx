import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { ReviewReport } from "./review-report";
import { Card, PageHead, StatusBadge } from "@/components/ui";
import { day } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";

type ReportRow = {
  id: string;
  name: string;
  organization?: string | null;
  triedValue?: string | null;
  hasFile: boolean;
  status: string;
  createdAt: string;
};

type ReportDetail = ReportRow & {
  email: string;
  note: string;
  reviewedAt?: string | null;
  reviewNote?: string | null;
};

type AttemptRow = {
  id: string;
  method: string;
  result: string;
  query?: string | null;
  nameMismatch: boolean;
  country?: string | null;
  at: string;
};

type Paged<T> = { items: T[]; totalItems: number };

// The quality manager's surface: the reports sent from the public verification page, and the verification log
// (CERT-F09). Both are quality.view on the API, which is what the sidebar entry points at.
export default async function QualityPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await currentUser();
  if (!me.permissions.includes("quality.view")) notFound();
  const [t, params] = await Promise.all([getTranslations("quality"), searchParams]);
  const [reports, attempts] = await Promise.all([
    backendGet<Paged<ReportRow>>("verification/reports?pageSize=50"),
    backendGet<Paged<AttemptRow>>("verification/attempts?pageSize=50"),
  ]);
  const rows = reports.success ? reports.data?.items ?? [] : [];
  const log = attempts.success ? attempts.data?.items ?? [] : [];
  const open = rows.filter((row) => row.status === "New");
  const selected = params.report ? await backendGet<ReportDetail>(`verification/reports/${params.report}`) : null;

  return (
    <div className="flex flex-col gap-6">
      <PageHead title={t("title")} subtitle={t("subtitle")} />

      <Card title={t("reports")} extra={<span className="text-sm text-ink-muted">{t("openCount", { count: open.length })}</span>}>
        {!reports.success ? (
          <p role="alert" className="text-ink-muted">{t("loadFailed")}</p>
        ) : rows.length === 0 ? (
          <p className="text-ink-muted">{t("reportsEmpty")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-ink-muted">
                <tr>
                  {[t("col.name"), t("col.organization"), t("col.tried"), t("col.status"), t("col.at"), t("col.open")].map((header) => (
                    <th key={header} className="whitespace-nowrap px-2 py-2 text-start font-semibold">{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-t border-line align-top">
                    <td className="px-2 py-2">{row.name}</td>
                    <td className="px-2 py-2 text-ink-muted">{row.organization ?? "—"}</td>
                    <td className="px-2 py-2 font-mono text-[13px]" dir="ltr">{row.triedValue ?? "—"}</td>
                    <td className="px-2 py-2"><StatusBadge status={row.status} label={t(`status.${row.status}`)} /></td>
                    <td className="px-2 py-2 font-mono text-[13px] text-ink-muted">{day(row.createdAt)}</td>
                    <td className="px-2 py-2 text-end">
                      <Link href={`/quality?report=${row.id}`} className="text-sm font-semibold text-accent-ink hover:underline">{t("open")}</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {selected?.success && selected.data ? (
        <Card title={t("reportDetail")}>
          <div className="flex flex-col gap-4">
            <dl className="grid gap-3 sm:grid-cols-2">
              {([
                [t("col.name"), selected.data.name],
                [t("col.organization"), selected.data.organization ?? "—"],
                [t("col.email"), selected.data.email],
                [t("col.tried"), selected.data.triedValue ?? "—"],
                [t("col.at"), day(selected.data.createdAt)],
                [t("col.status"), t(`status.${selected.data.status}`)],
              ] as const).map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs font-semibold text-ink-muted">{label}</dt>
                  <dd className="text-sm text-ink" dir="auto">{value}</dd>
                </div>
              ))}
            </dl>
            <div>
              <p className="text-xs font-semibold text-ink-muted">{t("col.note")}</p>
              <p className="whitespace-pre-line text-sm text-ink" dir="auto">{selected.data.note}</p>
            </div>
            {selected.data.reviewNote ? (
              <p className="rounded-md bg-surface-sunken px-3 py-2 text-sm text-ink-muted">{selected.data.reviewNote}</p>
            ) : null}
            <ReviewReport id={selected.data.id} reviewed={Boolean(selected.data.reviewedAt)} />
          </div>
        </Card>
      ) : null}

      <Card title={t("log")}>
        {!attempts.success ? (
          <p role="alert" className="text-ink-muted">{t("loadFailed")}</p>
        ) : log.length === 0 ? (
          <p className="text-ink-muted">{t("logEmpty")}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line text-sm">
            {log.map((attempt) => (
              <li key={attempt.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={attempt.result} label={t(`result.${attempt.result}`)} />
                  <bdi className="font-mono text-[13px]" dir="ltr">{attempt.query ?? "—"}</bdi>
                  <span className="text-ink-muted">{attempt.method}</span>
                  {attempt.nameMismatch ? <span className="text-xs font-semibold text-pending">{t("nameMismatch")}</span> : null}
                </span>
                <span className="font-mono text-[13px] text-ink-muted">{day(attempt.at)}{attempt.country ? ` · ${attempt.country}` : ""}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
