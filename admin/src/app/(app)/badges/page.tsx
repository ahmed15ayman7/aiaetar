import { BadgeCheck } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { DataTable } from "@/components/data-table";
import { FilterBar } from "@/components/filters";
import { Alert, FilterChips, PageHead, Pagination, StatusBadge, buttonClass } from "@/components/ui";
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

      <Alert tone="info">{t("wordingNotice")}</Alert>

      <FilterChips
        label={t("statusFilter")}
        options={[
          { label: t("all"), href: filterHref(PATH, f, { status: undefined }), current: !f.status },
          ...STATUSES.map((s) => ({ label: t(`status.${s}`), href: filterHref(PATH, f, { status: s }), current: f.status === s })),
        ]}
      />
      <DataTable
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
              { kind: "select", name: "type", label: t("field"), allLabel: t("allFields"), options: badgeTypes.map((x) => ({ value: x, label: t(`type.${x}`) })) },
              { kind: "search", name: "q", label: t("search"), placeholder: t("search") },
            ]}
          />
        }
        empty={t("empty")}
        columns={[t("number"), t("facility"), t("field"), t("conditions"), t("expires"), t("statusCol")]}
        rows={page.items.map((b) => {
          const status = t(`status.${b.status}`);
          return {
            id: b.id,
            texts: [b.number ?? "", b.facilityName, t(`type.${b.type}`), `${b.completedConditions}/8`, day(b.expiresAt), status],
            cells: [
              <span key="n" className="ai-mono" dir="ltr">{b.number ?? "—"}</span>,
              <Link key="f" href={`/badges/${b.id}`} className="font-semibold text-accent-ink hover:underline">{b.facilityName}</Link>,
              t(`type.${b.type}`),
              <span key="c" className="ai-mono" style={b.completedConditions === 8 ? { color: "var(--status-valid)" } : undefined}>{b.completedConditions}/8</span>,
              <span key="e" className="ai-row" style={{ gap: 8 }}>
                <span className="ai-mono">{day(b.expiresAt)}</span>
                {renewalDue(b) ? <StatusBadge status="Warning" label={t("renewalDue")} /> : null}
              </span>,
              <StatusBadge key="s" status={b.status} label={status} />,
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
            hrefFor={(n) => pageHref(PATH, { q: f.q, status: f.status, type: f.type }, n)}
          />
        }
      />
    </div>
  );
}
