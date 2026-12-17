import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { InviteUser, type RoleOption } from "@/components/invite-user";
import { Register } from "@/components/register";
import { ResendInvitation } from "@/components/resend-invitation";
import { StatusBadge } from "@/components/ui";
import { dateTime } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";

type Row = { id: string; fullName: string; email: string; roleDisplayName?: string | null; isActive: boolean; hasPassword: boolean; twoFactorEnabled: boolean; isLockedOut: boolean; lastLoginAt?: string | null };

export default async function UsersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await currentUser();
  if (!me.permissions.includes("users.manage")) notFound();
  const [t, nav, f, catalog] = await Promise.all([getTranslations("users"), getTranslations("nav"), searchParams, backendGet<{ roles: RoleOption[] }>("permissions")]);
  return (
    <Register<Row>
      path="/users"
      endpoint="users"
      title={nav("users")}
      subtitle={t("subtitle")}
      searchLabel={t("search")}
      filters={f}
      actions={<InviteUser roles={catalog.data?.roles ?? []} />}
      toQuery={(x) => ({ ...(x.q ? { search: x.q } : {}), ...(x.state === "active" ? { isActive: "true" } : x.state === "inactive" ? { isActive: "false" } : {}) })}
      chips={[{ param: "state", label: t("stateFilter"), options: [{ value: "active", label: t("active") }, { value: "inactive", label: t("inactive") }] }]}
      emptyText={t("empty")}
      rowKey={(r) => r.id}
      rowActions={(r) => [{ kind: "open", href: `/users/${r.id}` }]}
      columns={[
        { label: t("name"), cell: (r) => <Link href={`/users/${r.id}`} className="font-semibold text-ink">{r.fullName}</Link> },
        { label: t("email"), cell: (r) => <bdi>{r.email}</bdi> },
        { label: t("role"), cell: (r) => r.roleDisplayName ?? "—" },
        { label: t("twoFactor"), cell: (r) => (r.hasPassword ? (r.twoFactorEnabled ? t("on") : t("off")) : "—") },
        { label: t("lastLogin"), cell: (r) => <bdi className="font-mono text-[13px]">{dateTime(r.lastLoginAt)}</bdi> },
        {
          label: t("stateCol"),
          cell: (r) =>
            !r.hasPassword ? <StatusBadge status="Pending" label={t("pending")} /> : (
              <StatusBadge status={r.isLockedOut ? "Withdrawn" : r.isActive ? "Active" : "Inactive"} label={r.isLockedOut ? t("locked") : t(r.isActive ? "active" : "inactive")} />
            ),
        },
        { label: t("invitation"), cell: (r) => (r.hasPassword ? "—" : <ResendInvitation id={r.id} />) },
      ]}
    />
  );
}
