import { FilePlus2 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { FilterChips, PageHead, Pagination, StatusBadge, buttonClass } from "@/components/ui";
import { day, filterHref, pageHref, pageNumber } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { documentKinds } from "./document-kinds";

type Row = { id: string; kind: string; kindName: string; title: string; holderName: string; number?: string | null; status: string; issuedAt?: string | null };
type Page = { items: Row[]; pageIndex: number; totalPages: number; totalItems: number };
type Filters = { q?: string; kind?: string; status?: string; page?: string };

const PATH = "/documents";
const STATUSES = ["Draft", "PendingApproval", "Issued", "Withdrawn"];

// The rest of the document register (prototype "documents"): the results transcript, the professional assessment,
// and the four reports the institute prepares outside the system. Certificates and badges keep their own registers.
export default async function DocumentsPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const me = await currentUser();
  if (!me.permissions.includes("documents.view")) notFound();
  const canDraft = me.permissions.includes("documents.draft");

  const f = await searchParams;
  const query = new URLSearchParams({ pageIndex: String(pageNumber(f.page)), pageSize: "20" });
  if (f.q) query.set("search", f.q);
  if (f.kind) query.set("kind", f.kind);
  if (f.status) query.set("status", f.status);

  const [t, nav, list] = await Promise.all([
    getTranslations("documents"),
    getTranslations("nav"),
    backendGet<Page>(`documents?${query}`),
  ]);
  const page = list.data ?? { items: [], pageIndex: 1, totalPages: 0, totalItems: 0 };

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title={nav("documents")}
        subtitle={t("subtitle")}
        actions={
          canDraft ? (
            <Link href="/documents/new" className={buttonClass("primary")}>
              <FilePlus2 size={16} aria-hidden />
              {t("add")}
            </Link>
          ) : null
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterChips
          label={t("statusFilter")}
          options={[
            { label: t("all"), href: filterHref(PATH, f, { status: undefined }), current: !f.status },
            ...STATUSES.map((s) => ({ label: t(`status.${s}`), href: filterHref(PATH, f, { status: s }), current: f.status === s })),
          ]}
        />
        <form action={PATH} className="flex flex-wrap gap-2">
          {f.status ? <input type="hidden" name="status" value={f.status} /> : null}
          <select name="kind" defaultValue={f.kind ?? ""} aria-label={t("kindLabel")} className="ai-select" style={{ width: "auto" }}>
            <option value="">{t("allKinds")}</option>
            {documentKinds.map((k) => <option key={k} value={k}>{t(`kindNames.${k}`)}</option>)}
          </select>
          <input name="q" type="search" defaultValue={f.q} placeholder={t("search")} aria-label={t("search")}
            className="ai-input" style={{ width: 260, maxWidth: "100%" }} />
          <button type="submit" className={buttonClass("navy")}>{t("filter")}</button>
        </form>
      </div>

      <section className="ai-table" aria-labelledby="register">
        <div className="ai-table-bar"><h3 id="register" className="ai-table-title">{t("register")}</h3></div>
        {page.items.length === 0 ? (
          <p className="ai-table-empty" style={{ display: "block", margin: 0 }}>{t("empty")}</p>
        ) : (
          <div className="ai-table-scroll">
            <table>
              <thead>
                <tr>
                  {[t("number"), t("title"), t("kindCol"), t("holder"), t("issuedAt"), t("statusCol")].map((h) => (
                    <th key={h} scope="col">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {page.items.map((d) => (
                  <tr key={d.id}>
                    <td className="ai-mono" dir="ltr">{d.number ?? "—"}</td>
                    <td className="ai-td-lead max-w-80 truncate">
                      <Link href={`/documents/${d.id}`} style={{ fontWeight: 600 }}>{d.title}</Link>
                    </td>
                    <td>{t(`kindNames.${d.kind}`, { defaultValue: d.kindName })}</td>
                    <td className="ai-td-lead max-w-64 truncate" title={d.holderName}>{d.holderName}</td>
                    <td className="ai-mono">{day(d.issuedAt)}</td>
                    <td><StatusBadge status={d.status} label={t(`status.${d.status}`)} /></td>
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
          hrefFor={(n) => pageHref(PATH, { q: f.q, kind: f.kind, status: f.status }, n)}
        />
      </section>
    </div>
  );
}
