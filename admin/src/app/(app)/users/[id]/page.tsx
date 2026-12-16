import { Mail } from "lucide-react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { RecordHistory } from "@/components/record-history";
import { Card, Detail, PageHead, StatusBadge } from "@/components/ui";
import { dateTime } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { UserForm, type Catalog, type User } from "../user-form";
import { UserActions } from "./user-actions";
import { UserPermissions } from "./user-permissions";

// The detail rows are data for <Detail>, which keys each row when it renders it.
/* eslint-disable react/jsx-key */

type Details = User & {
  id: string; email: string; fullName: string; roleDisplayName?: string | null; isActive: boolean; twoFactorEnabled: boolean; twoFactorRequired: boolean;
  isLockedOut: boolean; lastLoginAt?: string | null; createdAt: string; effectivePermissions: string[];
};

// One panel account (prototype ProfilePage for users): identity, account state, its permissions and its history.
export default async function UserPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await currentUser();
  if (!me.permissions.includes("users.manage")) notFound();

  const { id } = await params;
  const [t, nav, result, catalog] = await Promise.all([
    getTranslations("users"),
    getTranslations("nav"),
    backendGet<Details>(`users/${id}`),
    backendGet<Catalog>("permissions"),
  ]);
  if (!result.success || !result.data || !catalog.data) notFound();
  const u = result.data;
  // The CEO's account is the root of every permission: nobody edits it from here, the backend refuses it too.
  const locked = u.role === "ceo";

  return (
    <>
      <PageHead title={u.fullName} crumbs={[[nav("home"), "/"], [nav("users"), "/users"], [u.fullName]]}>
        <UserActions id={u.id} invite={!u.lastLoginAt} reset={u.twoFactorEnabled} />
      </PageHead>

      <section className="pf-head enter">
        <div className="pf-avw"><span className="av lg" aria-hidden>{u.fullName.trim().charAt(0)}</span></div>
        <div className="pf-id">
          <div className="ai-row">
            <h2>{u.fullName}</h2>
            <StatusBadge status={u.isActive && !u.isLockedOut ? "Active" : "Inactive"} label={t(u.isLockedOut ? "locked" : u.isActive ? "active" : "suspended")} />
          </div>
          {u.fullNameAr && u.fullNameAr !== u.fullName ? <p className="pf-other">{u.fullNameAr}</p> : null}
          <p className="pf-sub">{u.roleDisplayName ?? "—"}</p>
        </div>
        <div className="pf-contact">
          <a className="pf-c" href={`mailto:${u.email}`}><Mail className="ai-icon" aria-hidden /><span className="ai-mono" dir="ltr">{u.email}</span></a>
        </div>
      </section>

      <div className="grid-2">
        <div className="stack">
          <Card title={t("account")}>
            <Detail
              items={[
                [t("role"), u.roleDisplayName ?? "—"],
                [t("twoFactor"), t(u.twoFactorEnabled ? "on" : u.twoFactorRequired ? "required" : "off")],
                [t("permissionsCount"), <span className="ai-mono">{u.effectivePermissions.length} / {catalog.data.permissions.length}</span>],
                [t("created"), <span className="ai-mono">{dateTime(u.createdAt)}</span>],
                [t("lastLogin"), <span className="ai-mono">{dateTime(u.lastLoginAt)}</span>],
              ]}
            />
          </Card>
          {locked ? null : (
            <Card title={t("editTitle")}>
              <UserForm user={u} roles={catalog.data.roles} />
            </Card>
          )}
        </div>
        <div className="stack">
          {me.permissions.includes("audit.view") ? <RecordHistory entity="User" id={u.id} /> : null}
        </div>
      </div>

      <UserPermissions id={u.id} effective={u.effectivePermissions} role={u.role} catalog={catalog.data} locked={locked} />
    </>
  );
}
