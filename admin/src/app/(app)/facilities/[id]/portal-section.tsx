"use client";

import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { FormFooter, useAction, useForm } from "@/components/form";
import { Dialog } from "@/components/dialog";
import { Button, Card, Field, Select, StatusBadge, buttonClass } from "@/components/ui";
import { api } from "@/lib/api";
import { portalRoles, type Department, type FacilityAccount } from "@/lib/portal";
import * as rules from "@/lib/rules";

// Who signs in to this facility's portal. Only the institute gives an account to the general manager; the rest the
// facility adds itself or the institute adds here.
export function PortalSection({ facilityId, accounts, departments }: { facilityId: string; accounts: FacilityAccount[]; departments: Department[] }) {
  const t = useTranslations("facilityPortal");
  const u = useTranslations("portal.users");
  const role = useTranslations("portal.role");
  const router = useRouter();
  const action = useAction();
  const [editing, setEditing] = useState<FacilityAccount | "new" | null>(null);
  const base = `facilities/${facilityId}`;
  const refresh = () => router.refresh();
  const department = useForm<Department>({
    fields: ["name", "nameAr"], idPrefix: "department", success: t("departmentAdded"),
    check: (v) => ({ name: rules.first(rules.required(v.name), rules.maxLength(v.name, 120)), nameAr: rules.maxLength(v.nameAr, 120) }),
  });

  return (
    <Card
      title={t("title")}
      extra={<span className="ai-row"><Link href={`/facility-requests?facilityId=${facilityId}`} className={buttonClass("outline", "sm")}>{t("requests")}</Link><Button size="sm" onClick={() => setEditing("new")}>{u("add")}</Button></span>}
    >
      <p className="small muted" style={{ marginTop: 0 }}>{t("hint")}</p>
      {accounts.length ? (
        <ul className="flex flex-col divide-y divide-line">
          {accounts.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="font-semibold">{a.name}</p>
                <p className="text-[13px] text-ink-muted">{role(a.role)}{a.department ? ` · ${a.department}` : ""} · <bdi>{a.email}</bdi></p>
              </div>
              <div className="ai-row">
                <StatusBadge status={!a.isActive ? "Inactive" : a.invited ? "Pending" : "Active"} label={t(!a.isActive ? "stopped" : a.invited ? "invited" : "active")} />
                {a.invited && a.isActive ? <Button size="sm" variant="outline" disabled={action.busy} onClick={() => void action.run(() => api.post(`${base}/accounts/${a.id}/resend-invitation`, {}), u("resent"))}>{u("resend")}</Button> : null}
                <Button size="sm" variant="outline" aria-label={u("editOf", { name: a.name })} onClick={() => setEditing(a)}>{u("edit")}</Button>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="muted">{t("noAccounts")}</p>}

      <h3 className="ai-field-label" style={{ marginTop: 20 }}>{t("departments")}</h3>
      <ul className="ai-row" style={{ flexWrap: "wrap", margin: "8px 0 16px" }}>
        {departments.length ? departments.map((d) => (
          <li key={d.id} className="flex items-center gap-2 rounded-full border border-line px-3 py-1 text-sm">
            {d.name}
            <button type="button" className="text-ink-muted hover:text-revoked" aria-label={t("deleteDepartment", { name: d.name })} disabled={action.busy} onClick={() => void action.run(() => api.del(`${base}/departments/${d.id}`), t("departmentDeleted"), refresh)}><X size={14} aria-hidden /></button>
          </li>
        )) : <li className="muted small">{t("noDepartments")}</li>}
      </ul>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          const form = event.currentTarget;
          return department.handle((v) => api.post<Department>(`${base}/departments`, { name: v.name.trim(), nameAr: v.nameAr.trim() || null }), () => { form.reset(); refresh(); })(event);
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("departmentName")} required maxLength={120} dir="ltr" {...department.field("name")} />
          <Field label={t("departmentNameAr")} maxLength={120} dir="rtl" {...department.field("nameAr")} />
        </div>
        <FormFooter form={department} submit={t("addDepartment")} />
      </form>

      <Dialog open={editing !== null} onClose={() => setEditing(null)} tone="info" title={editing && editing !== "new" ? editing.name : u("add")}>
        {editing ? <Account base={base} account={editing === "new" ? null : editing} departments={departments} close={() => setEditing(null)} /> : null}
      </Dialog>
    </Card>
  );
}

function Account({ base, account, departments, close }: { base: string; account: FacilityAccount | null; departments: Department[]; close: () => void }) {
  const t = useTranslations("facilityPortal");
  const u = useTranslations("portal.users");
  const names = useTranslations("portal.role");
  const common = useTranslations("common");
  const router = useRouter();
  const [role, setRole] = useState<string>(account?.role ?? "GeneralManager");
  const form = useForm<FacilityAccount>({
    fields: account ? ["role", "departmentId", "jobTitle"] : ["name", "nameAr", "email", "role", "departmentId", "jobTitle"],
    idPrefix: "account", success: account ? u("saved") : u("added"),
    check: (v): Record<string, rules.RuleError> => ({
      ...(account ? {} : { name: rules.first(rules.required(v.name), rules.maxLength(v.name, 200)), nameAr: rules.maxLength(v.nameAr, 200), email: rules.first(rules.required(v.email), rules.email(v.email)) }),
      jobTitle: rules.maxLength(v.jobTitle, 120),
      departmentId: role === "DepartmentHead" ? rules.required(v.departmentId) : null,
    }),
  });
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={form.handle((v) => {
        const shared = { role, departmentId: v.departmentId || null, jobTitle: v.jobTitle.trim() || null };
        return account
          ? api.put<FacilityAccount>(`${base}/accounts/${account.id}`, { ...shared, isActive: v.isActive === "true" })
          : api.post<FacilityAccount>(`${base}/accounts`, { ...shared, name: v.name.trim(), nameAr: v.nameAr.trim() || null, email: v.email.trim(), preferredLanguage: v.preferredLanguage });
      }, () => { close(); router.refresh(); })}
    >
      {account ? null : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("name")} required maxLength={200} dir="ltr" autoComplete="off" {...form.field("name")} />
            <Field label={t("nameAr")} maxLength={200} dir="rtl" autoComplete="off" {...form.field("nameAr")} />
          </div>
          <Field label={u("email")} type="email" required autoComplete="off" hint={u("emailHint")} {...form.field("email")} />
        </>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label={u("role")} value={role} {...form.field("role")} onChange={(e) => setRole(e.target.value)}>{portalRoles.map((r) => <option key={r} value={r}>{names(r)}</option>)}</Select>
        <Select label={u("department")} required={role === "DepartmentHead"} defaultValue={account?.departmentId ?? ""} {...form.field("departmentId")}><option value="">—</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</Select>
        <Field label={u("job")} maxLength={120} defaultValue={account?.jobTitle ?? ""} {...form.field("jobTitle")} />
        {account ? (
          <Select label={t("state")} id="account-isActive" name="isActive" defaultValue={String(account.isActive)}><option value="true">{t("active")}</option><option value="false">{t("stopped")}</option></Select>
        ) : (
          <Select label={t("language")} id="account-preferredLanguage" name="preferredLanguage" defaultValue="ar"><option value="ar">العربية</option><option value="en">English</option></Select>
        )}
      </div>
      <FormFooter form={form} submit={account ? common("save") : u("add")} cancel={{ label: common("cancel"), onClick: close }} />
    </form>
  );
}
