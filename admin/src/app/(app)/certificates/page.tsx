import { Award, Upload } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { StatusBadge, buttonClass } from "@/components/ui";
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

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[30px] font-bold leading-[42px] text-heading">{nav("certificates")}</h1>
          <p className="text-sm text-ink-muted">{t("subtitle")}</p>
        </div>
        {me.permissions.includes("certificates.view") || me.permissions.includes("reports.export") ? (
          <div className="flex flex-wrap items-start gap-3">
            {me.permissions.includes("reports.export") ? <ExportButton filters={{ status: f.status, templateCode: f.template, search: f.q }} /> : null}
            <Link href="/certificates/bulk-issues" className={buttonClass("outline")}>
              {(await getTranslations("bulkIssues"))("title")}
            </Link>
            {me.permissions.includes("certificates.draft") ? (
              <>
                <Link href="/certificates/bulk" className={buttonClass("outline")}>
                  <Upload size={16} aria-hidden />
                  {(await getTranslations("bulkIssue"))("title")}
                </Link>
                <Link href="/certificates/new" className={buttonClass("primary")}>
                  <Award size={16} aria-hidden />
                  {(await getTranslations("issue"))("open")}
                </Link>
              </>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label={t("statusFilter")} className="flex flex-wrap gap-2 text-sm">
          {[undefined, ...STATUSES].map((s) => (
            <Link
              key={s ?? "all"}
              href={href({ status: s })}
              aria-current={f.status === s ? "page" : undefined}
              className={`rounded-full px-3 py-1 ${f.status === s ? "bg-navy text-on-navy" : "bg-surface-sunken text-ink hover:bg-line"}`}
            >
              {s ? t(`status.${s}`) : t("all")}
            </Link>
          ))}
        </nav>
        <form action="/certificates" className="flex flex-wrap gap-2">
          {f.status ? <input type="hidden" name="status" value={f.status} /> : null}
          <select name="template" defaultValue={f.template ?? ""} aria-label={t("type")} className="h-11 rounded-md border border-line-strong bg-surface px-3 text-sm text-ink">
            <option value="">{t("allTypes")}</option>
            {(templates.data ?? []).map((x) => (
              <option key={x.code} value={x.typeCode}>{`${x.code} · ${x.name}`}</option>
            ))}
          </select>
          <input
            name="q"
            type="search"
            defaultValue={f.q}
            placeholder={t("search")}
            aria-label={t("search")}
            className="h-11 w-64 max-w-full rounded-md border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted"
          />
          <button type="submit" className={buttonClass("navy")}>{t("filter")}</button>
        </form>
      </div>

      <section className="rounded-lg bg-surface p-6 shadow-card" aria-labelledby="register">
        <h2 id="register" className="mb-4 text-[22px] font-bold leading-8 text-heading">{t("register")}</h2>
        {page.items.length === 0 ? (
          <p className="text-ink-muted">{t("empty")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-ink-muted">
                <tr>
                  {[t("serial"), t("holder"), t("type"), t("issuedAt"), t("statusCol")].map((h) => (
                    <th key={h} className="whitespace-nowrap px-2 py-2 text-start font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {page.items.map((c) => (
                  <tr key={c.id} className="border-t border-line hover:bg-surface-sunken">
                    <td className="whitespace-nowrap px-2 py-2 font-mono" dir="ltr">{c.serial ?? "—"}</td>
                    <td className="max-w-72 truncate px-2 py-2">
                      <Link href={`/certificates/${c.id}`} title={c.holderName} className="font-semibold text-accent-ink hover:underline">{c.holderName}</Link>
                    </td>
                    <td className="px-2 py-2"><span className="whitespace-nowrap font-mono">{c.templateCode}</span> · {c.templateName}</td>
                    <td className="whitespace-nowrap px-2 py-2 font-mono">{c.issuedAt?.slice(0, 10) ?? "—"}</td>
                    <td className="px-2 py-2"><StatusBadge status={c.status} label={t(`status.${c.status}`)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {page.totalPages > 1 ? (
          <div className="mt-4 flex items-center justify-between gap-3 text-sm text-ink-muted">
            <span>{t("page", { page: page.pageIndex, pages: page.totalPages, total: page.totalItems })}</span>
            <div className="flex gap-2">
              {page.pageIndex > 1 ? <Link href={href({ ...f, page: String(page.pageIndex - 1) })} className={buttonClass("outline")}>{t("prev")}</Link> : null}
              {page.pageIndex < page.totalPages ? <Link href={href({ ...f, page: String(page.pageIndex + 1) })} className={buttonClass("outline")}>{t("next")}</Link> : null}
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
