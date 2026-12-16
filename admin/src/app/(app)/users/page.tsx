import { UserPlus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { FilterChips, PageHead, Pagination, StatusBadge, buttonClass } from "@/components/ui";
import { dateTime, filterHref, pageHref, pageNumber } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import type { Catalog } from "./user-form";
import { currentUser } from "@/lib/server/current-user";

type Row = { id: string; fullName: string; email: string; role?: string | null; roleDisplayName?: string | null; isActive: boolean; twoFactorEnabled: boolean; isLockedOut: boolean; lastLoginAt?: string | null };
type Page = { items: Row[]; pageIndex: number; totalPages: number; totalItems: number };
type Filters = { q?: string; role?: string; state?: string; page?: string };

const PATH = "/users";

// Panel accounts (prototype Users › "المستخدمون"): who can sign in to the dashboard, their role and state.
export default async function UsersPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const me = await currentUser();
  if (!me.permissions.includes("users.manage")) notFound();

  const f = await searchParams;
  const query = new URLSearchParams({ pageIndex: String(pageNumber(f.page)), pageSize: "25" });
  if (f.q) query.set("search", f.q);
  if (f.role) query.set("role", f.role);
  if (f.state) query.set("isActive", String(f.state === "active"));

  const [t, nav, list, catalog] = await Promise.all([
    getTranslations("users"),
    getTranslations("nav"),
    backendGet<Page>(`users?${query}`),
    backendGet<Catalog>("permissions"),
  ]);
  const page = list.data ?? { items: [], pageIndex: 1, totalPages: 0, totalItems: 0 };

  return (
    <>
      <PageHead title={nav("users")} sub={t("subtitle")} crumbs={[[nav("home"), "/"], [nav("users")]]}>
        <Link href="/users/new" className={buttonClass("primary")}><UserPlus size={16} aria-hidden />{t("add")}</Link>
      </PageHead>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterChips
          label={t("state")}
          options={[
            { label: t("all"), href: filterHref(PATH, f, { state: undefined }), current: !f.state },
            { label: t("active"), href: filterHref(PATH, f, { state: "active" }), current: f.state === "active" },
            { label: t("suspended"), href: filterHref(PATH, f, { state: "suspended" }), current: f.state === "suspended" },
          ]}
        />
        <form action={PATH} className="flex flex-wrap gap-2">
          {f.state ? <input type="hidden" name="state" value={f.state} /> : null}
          <select name="role" defaultValue={f.role ?? ""} aria-label={t("role")} className="ai-select" style={{ width: 220 }}>
            <option value="">{t("allRoles")}</option>
            {catalog.data?.roles.map((r) => <option key={r.name} value={r.name}>{r.displayName}</option>)}
          </select>
          <input name="q" type="search" defaultValue={f.q} placeholder={t("search")} aria-label={t("search")} className="ai-input" style={{ width: 240, maxWidth: "100%" }} />
          <button type="submit" className={buttonClass("navy")}>{t("filter")}</button>
        </form>
      </div>

      <section className="ai-table" aria-labelledby="accounts">
        <div className="ai-table-bar"><h3 id="accounts" className="ai-table-title">{t("accounts")}</h3></div>
        {page.items.length === 0 ? (
          <p className="ai-table-empty" style={{ display: "block", margin: 0 }}>{t("empty")}</p>
        ) : (
          <div className="ai-table-scroll">
            <table>
              <thead>
                <tr>{[t("name"), t("email"), t("role"), t("stateCol"), t("twoFactor"), t("lastLogin")].map((h) => <th key={h} scope="col">{h}</th>)}</tr>
              </thead>
              <tbody>
                {page.items.map((u) => (
                  <tr key={u.id}>
                    <td className="ai-td-lead">
                      <span className="pf-cell">
                        <span className="av" aria-hidden>{u.fullName.trim().charAt(0)}</span>
                        <Link href={`/users/${u.id}`} style={{ fontWeight: 600 }}>{u.fullName}</Link>
                      </span>
                    </td>
                    <td className="ai-mono" dir="ltr">{u.email}</td>
                    <td>{u.roleDisplayName ?? "—"}</td>
                    <td>
                      <StatusBadge status={u.isActive && !u.isLockedOut ? "Active" : "Inactive"} label={t(u.isLockedOut ? "locked" : u.isActive ? "active" : "suspended")} />
                    </td>
                    <td>{t(u.twoFactorEnabled ? "on" : "off")}</td>
                    <td className="ai-mono">{dateTime(u.lastLoginAt)}</td>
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
          hrefFor={(n) => pageHref(PATH, { q: f.q, role: f.role, state: f.state }, n)}
        />
      </section>
    </>
  );
}
