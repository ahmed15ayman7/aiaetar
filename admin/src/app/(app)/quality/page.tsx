import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { ReviewReport } from "./review-report";
import { Alert, Card, Detail, PageHead, StatusBadge } from "@/components/ui";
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

      <Card title={t("reports")} extra={<span className="small muted">{t("openCount", { count: open.length })}</span>}>
        {!reports.success ? (
          <p role="alert" className="muted">{t("loadFailed")}</p>
        ) : rows.length === 0 ? (
          <p className="muted">{t("reportsEmpty")}</p>
        ) : (
          <div className="ai-table">
            <div className="ai-table-scroll">
              <table>
                <thead>
                  <tr>
                    {[t("col.name"), t("col.organization"), t("col.tried"), t("col.status"), t("col.at"), t("col.open")].map((header) => (
                      <th key={header}>{header}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <td>{row.name}</td>
                      <td className="muted">{row.organization ?? "—"}</td>
                      <td className="ai-mono" dir="ltr">{row.triedValue ?? "—"}</td>
                      <td><StatusBadge status={row.status} label={t(`status.${row.status}`)} /></td>
                      <td className="ai-mono muted">{day(row.createdAt)}</td>
                      <td>
                        <Link href={`/quality?report=${row.id}`} className="card-link">{t("open")}</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Card>

      {selected?.success && selected.data ? (
        <Card title={t("reportDetail")}>
          <div className="flex flex-col gap-4">
            <Detail
              items={[
                [t("col.name"), selected.data.name],
                [t("col.organization"), selected.data.organization ?? "—"],
                [t("col.email"), <bdi key="e" dir="ltr">{selected.data.email}</bdi>],
                [t("col.tried"), selected.data.triedValue ?? "—"],
                [t("col.at"), day(selected.data.createdAt)],
                [t("col.status"), t(`status.${selected.data.status}`)],
                [t("col.note"), <span key="n" style={{ whiteSpace: "pre-line" }} dir="auto">{selected.data.note}</span>],
              ]}
            />
            {selected.data.reviewNote ? (
              <Alert tone="info">{selected.data.reviewNote}</Alert>
            ) : null}
            <ReviewReport id={selected.data.id} reviewed={Boolean(selected.data.reviewedAt)} />
          </div>
        </Card>
      ) : null}

      <Card title={t("log")}>
        {!attempts.success ? (
          <p role="alert" className="muted">{t("loadFailed")}</p>
        ) : log.length === 0 ? (
          <p className="muted">{t("logEmpty")}</p>
        ) : (
          <div>
            {log.map((attempt) => (
              <div key={attempt.id} className="list-row small">
                <span className="tabs" style={{ alignItems: "center" }}>
                  <StatusBadge status={attempt.result} label={t(`result.${attempt.result}`)} />
                  <bdi className="ai-mono" dir="ltr">{attempt.query ?? "—"}</bdi>
                  <span className="muted">{attempt.method}</span>
                  {attempt.nameMismatch ? <StatusBadge status="Warning" label={t("nameMismatch")} /> : null}
                </span>
                <span className="ai-mono muted">{day(attempt.at)}{attempt.country ? ` · ${attempt.country}` : ""}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
