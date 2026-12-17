import { BadgeCheck } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { BadgeArt } from "@/components/badge-art";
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
      <div className="ai-row" style={{ justifyContent: "space-between" }}>
        <h2 className="card-h" style={{ margin: 0 }}>{t("register")} <span className="ai-table-n ai-mono">{page.totalItems}</span></h2>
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
      </div>
      {page.items.length === 0 ? (
        <Alert tone="info">{t("empty")}</Alert>
      ) : (
        <div className="badge-grid">
          {page.items.map((b) => (
            <Link key={b.id} href={`/badges/${b.id}`} className="ai-card bcard as-btn" style={{ textDecoration: "none" }}>
              <BadgeArt type={b.type} />
              <div style={{ minWidth: 0 }}>
                <b style={{ overflowWrap: "anywhere" }}>{b.facilityName}</b>
                <div className="small muted">{t(`type.${b.type}`)}</div>
                <div className="ai-mono small" dir="ltr" style={{ textAlign: "end" }}>{b.number ?? "—"}</div>
                <div className="ai-row" style={{ marginTop: 8, gap: 6 }}>
                  <StatusBadge status={b.status} label={t(`status.${b.status}`)} />
                  {renewalDue(b) ? <StatusBadge status="Warning" label={t("renewalDue")} /> : null}
                </div>
                <div className="small muted" style={{ marginTop: 6 }}>
                  {t("conditions")}: <bdi className="ai-mono">{b.completedConditions}/8</bdi>
                  {b.expiresAt ? <> · {t("expires")}: <bdi className="ai-mono">{day(b.expiresAt)}</bdi></> : null}
                </div>
              </div>
            </Link>
          ))}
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
    </div>
  );
}
