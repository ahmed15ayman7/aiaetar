import { Download, FileWarning } from "lucide-react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { PageHead, Pagination, StatusBadge, buttonClass } from "@/components/ui";
import { dateTime, pageHref, pageNumber } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";

type Row = {
  id: string;
  cohortId: string;
  cohortCode: string;
  programTitle: string;
  templateCode: string;
  templateName: string;
  status: string;
  totalRows: number;
  processedRows: number;
  succeededRows: number;
  failedRows: number;
  createdAt: string;
  confirmedAt?: string | null;
  completedAt?: string | null;
};
type Page = { items: Row[]; pageIndex: number; totalPages: number; totalItems: number };

const PATH = "/certificates/bulk-issues";

// The batches issued from Excel, and the printed approval minutes of each finished one (CERT-F04): the record the
// institute files for a batch, carrying every serial it issued. A batch still running has no minutes yet.
export default async function BulkIssuesPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const me = await currentUser();
  if (!me.permissions.includes("certificates.view")) notFound();
  const canDraft = me.permissions.includes("certificates.draft");

  const f = await searchParams;
  const [t, nav, bulk, list] = await Promise.all([
    getTranslations("bulkIssues"),
    getTranslations("nav"),
    getTranslations("bulkIssue"),
    backendGet<Page>(`certificates/bulk-issues?pageIndex=${pageNumber(f.page)}&pageSize=20`),
  ]);
  const page = list.data ?? { items: [], pageIndex: 1, totalPages: 0, totalItems: 0 };

  return (
    <div className="flex flex-col gap-6">
      <PageHead title={t("title")} subtitle={t("subtitle")} />

      <section className="ai-table" aria-labelledby="register">
        <div className="ai-table-bar"><h3 id="register" className="ai-table-title">{t("register")}</h3></div>
        {page.items.length === 0 ? (
          <p className="ai-table-empty" style={{ display: "block", margin: 0 }}>{t("empty")}</p>
        ) : (
          <div className="ai-table-scroll">
            <table>
              <thead>
                <tr>
                  {[t("batch"), t("certificate"), t("rows"), t("statusCol"), t("created"), t("completed"), t("minutes")].map((h) => (
                    <th key={h} scope="col">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {page.items.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <div className="font-semibold">{r.programTitle}</div>
                      <bdi className="font-mono text-[13px] text-ink-muted">{r.cohortCode}</bdi>
                    </td>
                    <td><span className="font-mono">{r.templateCode}</span> · {r.templateName}</td>
                    <td className="ai-mono">
                      {t("rowCount", { succeeded: r.succeededRows, failed: r.failedRows, total: r.totalRows })}
                    </td>
                    <td><StatusBadge status={r.status} label={bulk(`status.${r.status}`)} /></td>
                    <td className="ai-mono">{dateTime(r.createdAt)}</td>
                    <td className="ai-mono">{dateTime(r.completedAt)}</td>
                    <td>
                      <div className="flex flex-wrap gap-2">
                        {r.status === "Completed" ? (
                          <a href={`/api/backend/certificates/bulk-issues/${r.id}/minutes`} className={buttonClass("outline")}>
                            <Download size={16} aria-hidden />
                            {t("download")}
                          </a>
                        ) : (
                          <span className="text-ink-muted">{t("notYet")}</span>
                        )}
                        {canDraft && r.failedRows > 0 ? (
                          <a href={`/api/backend/certificates/bulk-issues/${r.id}/errors`} className={buttonClass("outline")}>
                            <FileWarning size={16} aria-hidden />
                            {bulk("errorReport")}
                          </a>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          pageIndex={page.pageIndex}
          totalPages={page.totalPages}
          totalItems={page.totalItems}
          label={t("page", { page: page.pageIndex, pages: page.totalPages, total: page.totalItems })}
          prev={t("prev")}
          next={t("next")}
          hrefFor={(n) => pageHref(PATH, {}, n)}
        />
      </section>

      <p className="text-sm text-ink-muted">{nav("certificates")} · {t("note")}</p>
    </div>
  );
}
