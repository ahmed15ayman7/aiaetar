import { Award, Upload, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { DataTable } from "@/components/data-table";
import { FilterBar } from "@/components/filters";
import { FilterChips, PageHead, Pagination, StatusBadge, buttonClass } from "@/components/ui";
import { day, filterHref, pageHref, pageNumber } from "@/lib/format";
import { ExportButton } from "@/components/export-button";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";

type Row = { id: string; serial?: string | null; templateCode: string; templateName: string; holderName: string; status: string; issuedAt?: string | null };
type Page = { items: Row[]; pageIndex: number; totalPages: number; totalItems: number };
type Template = { code: string; typeCode: string; name: string };
type Filters = { status?: string; template?: string; q?: string; page?: string };

const PATH = "/certificates";
const STATUSES = ["PendingApproval", "Issued", "Returned", "Draft", "Suspended", "Expired", "Revoked"];

// The certificate register (prototype "certificates"). Filters live in the URL, so the page stays a server component
// and a filtered view can be shared or bookmarked.
export default async function CertificatesPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const me = await currentUser();
  if (!me.permissions.includes("certificates.view")) notFound();

  const f = await searchParams;
  const query = new URLSearchParams({ pageIndex: String(pageNumber(f.page)), pageSize: "20" });
  if (f.status) query.set("status", f.status);
  if (f.template) query.set("templateCode", f.template);
  if (f.q) query.set("search", f.q);

  const [t, nav, list, templates] = await Promise.all([
    getTranslations("certificates"),
    getTranslations("nav"),
    backendGet<Page>(`certificates?${query}`),
    backendGet<Template[]>("certificates/templates"),
  ]);
  const page = list.data ?? { items: [], pageIndex: 1, totalPages: 0, totalItems: 0 };

  const filterLink = (status?: string) => filterHref(PATH, f, { status });

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title={nav("certificates")}
        subtitle={t("subtitle")}
        actions={
          <>
            {me.permissions.includes("reports.export") ? <ExportButton endpoint="certificates/export" filters={{ status: f.status, templateCode: f.template, search: f.q }} /> : null}
            <Link href="/certificates/bulk-issues" className={buttonClass("outline")}>
              {(await getTranslations("bulkIssues"))("title")}
            </Link>
            {me.permissions.includes("certificates.draft") ? (
              <>
                <Link href="/certificates/bulk" className={buttonClass("outline")}>
                  <Upload size={16} aria-hidden />
                  {(await getTranslations("bulkIssue"))("title")}
                </Link>
                <Link href="/certificates/group" className={buttonClass("outline")}>
                  <Users size={16} aria-hidden />
                  {(await getTranslations("groupIssue"))("open")}
                </Link>
                <Link href="/certificates/new" className={buttonClass("primary")}>
                  <Award size={16} aria-hidden />
                  {(await getTranslations("issue"))("open")}
                </Link>
              </>
            ) : null}
          </>
        }
      />

      <FilterChips
        label={t("statusFilter")}
        options={[
          { label: t("all"), href: filterLink(undefined), current: !f.status },
          ...STATUSES.map((s) => ({ label: t(`status.${s}`), href: filterLink(s), current: f.status === s })),
        ]}
      />
      <DataTable
        lead={1}
        tableId={PATH}
        label={t("register")}
        title={<h2 className="ai-table-title">{t("register")}<span className="ai-table-n ai-mono">{page.totalItems}</span></h2>}
        tools={
          <FilterBar
            path={PATH}
            initial={{ ...f }}
            carry={["status"]}
            submit={t("filter")}
            fields={[
              {
                kind: "select",
                name: "template",
                label: t("type"),
                allLabel: t("allTypes"),
                options: (templates.data ?? []).map((x) => ({ value: x.typeCode, label: `${x.code} · ${x.name}` })),
              },
              { kind: "search", name: "q", label: t("search"), placeholder: t("search") },
            ]}
          />
        }
        empty={t("empty")}
        columns={[t("serial"), t("holder"), t("type"), t("issuedAt"), t("statusCol")]}
        rows={page.items.map((c) => {
          const status = t(`status.${c.status}`);
          return {
            id: c.id,
            actions: [
              { kind: "open", href: `/certificates/${c.id}` },
              ...(c.serial ? [{ kind: "pdf", href: `/api/backend/certificates/${c.id}/pdf` } as const] : []),
              ...(me.permissions.includes("certificates.draft") && !["Issued", "Suspended", "Revoked"].includes(c.status) ? [{ kind: "delete", path: `certificates/${c.id}` } as const] : []),
            ],
            texts: [c.serial ?? "", c.holderName, `${c.templateCode} ${c.templateName}`, day(c.issuedAt), status],
            cells: [
              <span key="n" className="ai-mono" dir="ltr">{c.serial ?? "—"}</span>,
              <Link key="h" href={`/certificates/${c.id}`} title={c.holderName} className="font-semibold text-accent-ink hover:underline">{c.holderName}</Link>,
              <span key="t"><span className="ai-mono">{c.templateCode}</span> · {c.templateName}</span>,
              <span key="i" className="ai-mono">{day(c.issuedAt)}</span>,
              <StatusBadge key="s" status={c.status} label={status} />,
            ],
          };
        })}
        foot={
          <Pagination
            pageIndex={page.pageIndex}
            totalPages={page.totalPages}
            totalItems={page.totalItems}
            label={t("page", { page: page.pageIndex, pages: page.totalPages, total: page.totalItems })}
            prev={t("prev")}
            next={t("next")}
            hrefFor={(n) => pageHref(PATH, { q: f.q, template: f.template, status: f.status }, n)}
          />
        }
      />
    </div>
  );
}
