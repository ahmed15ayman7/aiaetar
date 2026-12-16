import { Award, Search, Upload } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { PageHead, StatusBadge, TableFoot, buttonClass } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { ExportButton } from "./export-button";

type Row = { id: string; serial?: string | null; templateCode: string; templateName: string; holderName: string; status: string; issuedAt?: string | null };
type Page = { items: Row[]; pageIndex: number; totalPages: number; totalItems: number };
type Template = { code: string; typeCode: string; name: string };
type Filters = { status?: string; template?: string; q?: string; page?: string };

const STATUSES = ["PendingApproval", "Issued", "Returned", "Draft", "Suspended", "Expired", "Revoked"];

// The certificate register (prototype "certificates"). Filters live in the URL, so the page stays a server component
// and a filtered view can be shared or bookmarked.
export default async function CertificatesPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const me = await currentUser();
  if (!me.permissions.includes("certificates.view")) notFound();

  const f = await searchParams;
  const query = new URLSearchParams({ pageIndex: f.page ?? "1", pageSize: "20" });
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
  const href = (change: Filters) => {
    const next = new URLSearchParams(Object.entries({ ...f, page: undefined, ...change }).filter(([, v]) => v) as [string, string][]);
    return `/certificates${next.size ? `?${next}` : ""}`;
  };

  const tmpl = await Promise.all([getTranslations("bulkIssue"), getTranslations("issue"), getTranslations("bulkIssues")]);
  return (
    <>
      <PageHead title={nav("certificates")} sub={t("subtitle")} crumbs={[[nav("home"), "/"], [nav("certificates")]]}>
        {me.permissions.includes("reports.export") ? <ExportButton filters={{ status: f.status, templateCode: f.template, search: f.q }} /> : null}
        {me.permissions.includes("certificates.view") || me.permissions.includes("reports.export") ? (
          <Link href="/certificates/bulk-issues" className={buttonClass("outline")}>{tmpl[2]("title")}</Link>
        ) : null}
        {me.permissions.includes("certificates.draft") ? (
          <>
            <Link href="/certificates/bulk" className={buttonClass("outline")}>
              <Upload className="ai-icon" aria-hidden />
              {tmpl[0]("title")}
            </Link>
            <Link href="/certificates/new" className={buttonClass("primary")}>
              <Award className="ai-icon" aria-hidden />
              {tmpl[1]("open")}
            </Link>
          </>
        ) : null}
      </PageHead>

      <nav aria-label={t("statusFilter")} className="tabs">
        {[undefined, ...STATUSES].map((s) => (
          <Link key={s ?? "all"} href={href({ status: s })} aria-current={f.status === s ? "page" : undefined} className="tab">
            {s ? t(`status.${s}`) : t("all")}
          </Link>
        ))}
      </nav>

      <section className="ai-table" aria-labelledby="register">
        <div className="ai-table-bar">
          <h3 id="register" className="ai-table-title">{t("register")}<span className="ai-table-n ai-mono">{page.totalItems}</span></h3>
          <form action="/certificates" className="ai-row" style={{ flex: "1 1 auto", justifyContent: "flex-end" }}>
            {f.status ? <input type="hidden" name="status" value={f.status} /> : null}
            <div className="ai-search">
              <Search className="ai-icon" aria-hidden />
              <input name="q" type="search" defaultValue={f.q} placeholder={t("search")} aria-label={t("search")} className="ai-input" />
            </div>
            <select name="template" defaultValue={f.template ?? ""} aria-label={t("type")} className="ai-select" style={{ width: "auto", maxWidth: 260 }}>
              <option value="">{t("allTypes")}</option>
              {(templates.data ?? []).map((x) => (
                <option key={x.code} value={x.typeCode}>{`${x.code} · ${x.name}`}</option>
              ))}
            </select>
            <button type="submit" className={buttonClass("navy", "md")}>{t("filter")}</button>
          </form>
        </div>
        <div className="ai-table-scroll">
          <table>
            <thead>
              <tr>{[t("serial"), t("holder"), t("type"), t("issuedAt"), t("statusCol")].map((h) => <th key={h} scope="col">{h}</th>)}</tr>
            </thead>
            <tbody>
              {page.items.length === 0 ? (
                <tr><td colSpan={5} className="ai-table-empty">{t("empty")}</td></tr>
              ) : page.items.map((c) => (
                <tr key={c.id}>
                  <td className="ai-mono">{c.serial ?? "—"}</td>
                  <td className="ai-td-lead max-w-72 truncate"><Link href={`/certificates/${c.id}`} title={c.holderName} style={{ fontWeight: 600 }}>{c.holderName}</Link></td>
                  <td><span className="ai-mono">{c.templateCode}</span> · {c.templateName}</td>
                  <td className="ai-mono">{c.issuedAt?.slice(0, 10) ?? "—"}</td>
                  <td><StatusBadge status={c.status} label={t(`status.${c.status}`)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <TableFoot page={page.pageIndex} pages={page.totalPages} size={20} total={page.totalItems} href={(n) => href({ ...f, page: String(n) })} />
      </section>
    </>
  );
}
