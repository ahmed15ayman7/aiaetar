"use client";

import { AtSign, Check, Mail, Pencil, Plus, User } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useAction, useForm } from "@/components/form";
import { Avatar, Btn, Card, FormFoot, Modal, Page, PickField, Segment, Switch, Table, Tag, TextField } from "@/components/portal/kit";
import { api } from "@/lib/api";
import { canOpen, portalRoles, portalSections, type Department, type FacilityAccount, type PortalSection } from "@/lib/portal";
import * as rules from "@/lib/rules";

const roles = ["Employee", "DepartmentHead", "QualityManager"] as const;
const own: PortalSection[] = ["home", "findings", "training"];

export function UsersView({ users, departments }: { users: FacilityAccount[]; departments: Department[] }) {
  const t = useTranslations("portal.users");
  const names = useTranslations("portal");
  const router = useRouter();
  const action = useAction();
  const [editing, setEditing] = useState<FacilityAccount | "new" | null>(null);
  const setActive = (u: FacilityAccount, isActive: boolean) => void action.run(() => api.put(`portal/users/${u.id}`, { role: u.role, departmentId: u.departmentId ?? null, jobTitle: u.jobTitle ?? null, isActive }), t(isActive ? "started" : "stopped", { name: u.name }), () => router.refresh());
  return (
    <Page section="users" title={t("title")} sub={t("sub")} act={<Btn k="fp-p" icon={<Plus className="fp-i" />} onClick={() => setEditing("new")}>{t("add")}</Btn>}>
      <Card title={t("accounts")}>
        <Table h={[t("user"), t("role"), t("department"), t("active"), ""]} r={users.map((u) => {
          const gm = u.role === "GeneralManager";
          return [
            <div key="u" className="fp-row fp-nw"><Avatar name={u.name} /><div><b>{u.name}</b><small>{u.jobTitle ? `${u.jobTitle} · ` : ""}<bdi>{u.email}</bdi></small></div></div>,
            names(`role.${u.role}`), u.department ?? "—",
            gm ? <Tag key="a" k="ok">{t("always")}</Tag> : <Switch key="a" on={u.isActive} disabled={action.busy} label={t("activeOf", { name: u.name })} onChange={(on) => setActive(u, on)} />,
            gm ? null : (
              <div key="b" className="fp-row fp-nw">
                {u.invited ? <Btn k="fp-s" icon={<Mail className="fp-i" />} disabled={action.busy} onClick={() => void action.run(() => api.post(`portal/users/${u.id}/resend-invitation`, {}), t("resent"))}>{t("resend")}</Btn> : null}
                <Btn k="fp-s" icon={<Pencil className="fp-i" />} aria-label={t("editOf", { name: u.name })} onClick={() => setEditing(u)}>{t("edit")}</Btn>
              </div>
            ),
          ];
        })} />
      </Card>
      <Card title={t("who")}>
        <Table h={[t("section"), ...portalRoles.map((r) => names(`role.${r}`))]} r={(Object.keys(portalSections) as PortalSection[]).map((s) => [
          <b key="s">{names(`nav.${s}`)}</b>,
          ...portalRoles.map((r) => canOpen(r, s)
            ? <span key={r} className="fp-yes"><Check className="fp-i" />{r === "Employee" && s === "training" ? t("ownData") : r === "DepartmentHead" && own.includes(s) ? t("ownDepartment") : t("yes")}</span>
            : <small key={r}>{t("no")}</small>),
        ])} />
      </Card>
      {editing ? <Modal title={editing === "new" ? t("add") : editing.name} onClose={() => setEditing(null)}><Account user={editing === "new" ? null : editing} departments={departments} close={() => setEditing(null)} /></Modal> : null}
    </Page>
  );
}

function Account({ user, departments, close }: { user: FacilityAccount | null; departments: Department[]; close: () => void }) {
  const t = useTranslations("portal.users");
  const names = useTranslations("portal");
  const common = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const [role, setRole] = useState<string>(user?.role ?? "Employee");
  const form = useForm<FacilityAccount>({
    fields: user ? ["jobTitle", "departmentId"] : ["name", "jobTitle", "departmentId", "email"], draft: false, success: user ? t("saved") : t("added"),
    check: (v): Record<string, rules.RuleError> => ({
      ...(user ? {} : { name: rules.first(rules.required(v.name), rules.maxLength(v.name, 200)), email: rules.first(rules.required(v.email), rules.email(v.email)) }),
      jobTitle: rules.maxLength(v.jobTitle, 120),
      departmentId: role === "DepartmentHead" ? rules.required(v.departmentId) : null,
    }),
  });
  const send = (v: Record<string, string>) => {
    const shared = { role, departmentId: v.departmentId || null, jobTitle: v.jobTitle.trim() || null };
    return user
      ? api.put<FacilityAccount>(`portal/users/${user.id}`, { ...shared, isActive: user.isActive })
      : api.post<FacilityAccount>("portal/users", { ...shared, name: v.name.trim(), nameAr: null, email: v.email.trim(), preferredLanguage: locale });
  };
  return (
    <form className="fp-body" noValidate onSubmit={form.handle(send, () => { close(); router.refresh(); })}>
      {user ? null : <TextField label={t("name")} maxLength={200} icon={<User className="fp-i" />} autoComplete="off" {...form.field("name")} />}
      <div className="fp-two">
        <TextField label={t("job")} maxLength={120} defaultValue={user?.jobTitle ?? ""} {...form.field("jobTitle")} />
        <PickField label={t("department")} defaultValue={user?.departmentId ?? ""} {...form.field("departmentId")}><option value="">—</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</PickField>
      </div>
      {user ? null : <TextField label={t("email")} type="email" dir="ltr" icon={<AtSign className="fp-i" />} autoComplete="off" hint={t("emailHint")} {...form.field("email")} />}
      <div className="fp-f"><b>{t("role")}</b><Segment label={t("role")} value={role} onChange={setRole} options={roles.map((r) => [r, names(`role.${r}`)])} /><p className="fp-hint">{t(`sees.${role}`)}</p></div>
      <FormFoot busy={form.busy} failure={form.failure} submit={user ? common("save") : t("add")} onCancel={close} />
    </form>
  );
}
