import { BadgeCheck } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { FilterChips, PageHead, Pagination, StatusBadge, buttonClass } from "@/components/ui";
import { day, filterHref, pageHref, pageNumber, withinDays } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { badgeTypes } from "./badge-type";

type Row = { id: string; facilityId: string; facilityName: string; type: string; number?: string | null; status: string; expiresAt?: string | null; completedConditions: number };
type Page = { items: Row[]; pageIndex: number; totalPages: number; totalItems: number };
type Filters = { q?: string; status?: string; type?: string; page?: string };

const PATH = "/badges";
const STATUSES = ["Draft", "PendingApproval", "Issued", "Suspended", "Withdrawn"];

// Two months before the year is up, a badge is worth chasing: renewal starts where the current validity ends, so
// renewing early costs the facility nothing.
const renewalWindowDays = 60;

export default async function BadgesPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const me = await currentUser();
  if (!me.permissions.includes("badges.view")) notFound();
  const canDraft = me.permissions.includes("badges.draft");

  const f = await searchParams;
  const query = new URLSearchParams({ pageIndex: String(pageNumber(f.page)), pageSize: "20" });
  if (f.q) query.set("search", f.q);
  if (f.status) query.set("status", f.status);
  if (f.type) query.set("type", f.type);

  const [t, nav, list] = await Promise.all([
    getTranslations("badges"),
    getTranslations("nav"),
    backendGet<Page>(`badges?${query}`),
  ]);
  const page = list.data ?? { items: [], pageIndex: 1, totalPages: 0, totalItems: 0 };
  const renewalDue = (r: Row) => r.status === "Issued" && withinDays(r.expiresAt, renewalWindowDays);

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title={nav("badges")}
        subtitle={t("subtitle")}
        actions={
          canDraft ? (
            <Link href="/badges/new" className={buttonClass("primary")}>
              <BadgeCheck size={16} aria-hidden />
              {t("grant")}
            </Link>
          ) : null
        }
      />

      <p className="notice" style={{ margin: 0 }}>{t("wordingNotice")}</p>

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
          <select name="type" defaultValue={f.type ?? ""} aria-label={t("field")} className="ai-select" style={{ width: "auto" }}>
            <option value="">{t("allFields")}</option>
            {badgeTypes.map((x) => <option key={x} value={x}>{t(`type.${x}`)}</option>)}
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
                  {[t("number"), t("facility"), t("field"), t("conditions"), t("expires"), t("statusCol")].map((h) => (
                    <th key={h} scope="col">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {page.items.map((b) => (
                  <tr key={b.id}>
                    <td className="ai-mono" dir="ltr">{b.number ?? "—"}</td>
                    <td className="ai-td-lead max-w-72 truncate">
                      <Link href={`/badges/${b.id}`} style={{ fontWeight: 600 }}>{b.facilityName}</Link>
                    </td>
                    <td>{t(`type.${b.type}`)}</td>
                    <td>
                      <span className={`font-mono ${b.completedConditions === 8 ? "text-valid" : "text-ink"}`}>{b.completedConditions}/8</span>
                    </td>
                    <td>
                      <span className="font-mono">{day(b.expiresAt)}</span>
                      {renewalDue(b) ? <span className="ms-2 rounded-full bg-suspended-bg px-2 py-0.5 text-[13px] font-semibold text-suspended">{t("renewalDue")}</span> : null}
                    </td>
                    <td><StatusBadge status={b.status} label={t(`status.${b.status}`)} /></td>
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
          hrefFor={(n) => pageHref(PATH, { q: f.q, status: f.status, type: f.type }, n)}
        />
      </section>
    </div>
  );
}
