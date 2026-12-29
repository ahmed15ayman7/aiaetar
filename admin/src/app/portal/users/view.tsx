"use client";

import { AtSign, Check, KeyRound, Mail, Pencil, Plus, User } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useAction, useForm } from "@/components/form";
import { Avatar, Btn, Card, FormFoot, Modal, Page, PickField, Segment, Switch, Table, Tag, TextField } from "@/components/portal/kit";
import { api } from "@/lib/api";
import { grantable, grantedRoles, manages, portalRoles, portalSections, type Department, type FacilityAccount, type PortalAccess, type PortalRole, type PortalSection } from "@/lib/portal";
import * as rules from "@/lib/rules";

const roles = ["Employee", "DepartmentHead", "QualityManager"] as const;
const own: PortalSection[] = ["home", "findings", "training"];
const toggled = (list: PortalSection[], s: PortalSection) => (list.includes(s) ? list.filter((x) => x !== s) : [...list, s]);

export function UsersView({ users, departments, access }: { users: FacilityAccount[]; departments: Department[]; access: PortalAccess }) {
  const t = useTranslations("portal.users");
  const names = useTranslations("portal");
  const router = useRouter();
  const action = useAction();
  const [editing, setEditing] = useState<FacilityAccount | "new" | null>(null);
  const [granting, setGranting] = useState<FacilityAccount | null>(null);
  const setActive = (u: FacilityAccount, isActive: boolean) => void action.run(() => api.put(`portal/users/${u.id}`, { role: u.role, departmentId: u.departmentId ?? null, jobTitle: u.jobTitle ?? null, isActive }), t(isActive ? "started" : "stopped", { name: u.name }), () => router.refresh());
  return (
    <Page section="users" title={t("title")} sub={t("sub")} act={<Btn k="fp-p" icon={<Plus className="fp-i" />} onClick={() => setEditing("new")}>{t("add")}</Btn>}>
      <Card title={t("accounts")}>
        <Table h={[t("user"), t("role"), t("department"), t("active"), ""]} r={users.map((u) => {
          const gm = u.role === "GeneralManager";
          return [
            <div key="u" className="fp-row fp-nw"><Avatar name={u.name} /><div><b>{u.name}</b><small>{u.jobTitle ? `${u.jobTitle} · ` : ""}<bdi>{u.email}</bdi></small></div></div>,
            <div key="r">{names(`role.${u.role}`)}{u.ownSections ? <Tag k="wait">{t("own")}</Tag> : null}</div>, u.department ?? "—",
            gm ? <Tag key="a" k="ok">{t("always")}</Tag> : <Switch key="a" on={u.isActive} disabled={action.busy} label={t("activeOf", { name: u.name })} onChange={(on) => setActive(u, on)} />,
            gm ? null : (
              <div key="b" className="fp-row">
                {u.invited ? <Btn k="fp-s" icon={<Mail className="fp-i" />} disabled={action.busy} onClick={() => void action.run(() => api.post(`portal/users/${u.id}/resend-invitation`, {}), t("resent"))}>{t("resend")}</Btn> : null}
                <Btn k="fp-s" icon={<KeyRound className="fp-i" />} aria-label={t("accessOf", { name: u.name })} onClick={() => setGranting(u)}>{t("access")}</Btn>
                <Btn k="fp-s" icon={<Pencil className="fp-i" />} aria-label={t("editOf", { name: u.name })} onClick={() => setEditing(u)}>{t("edit")}</Btn>
              </div>
            ),
          ];
        })} />
      </Card>
      <Roles access={access} />
      {editing ? <Modal title={editing === "new" ? t("add") : editing.name} onClose={() => setEditing(null)}><Account user={editing === "new" ? null : editing} departments={departments} access={access} close={() => setEditing(null)} /></Modal> : null}
      {granting ? <Modal title={t("accessOf", { name: granting.name })} onClose={() => setGranting(null)}><PersonAccess user={granting} access={access} close={() => setGranting(null)} /></Modal> : null}
    </Page>
  );
}

// What each role opens. The general manager's own column and the users page are fixed: neither can be given or lost here.
function Roles({ access }: { access: PortalAccess }) {
  const t = useTranslations("portal.users");
  const names = useTranslations("portal");
  const common = useTranslations("common");
  const router = useRouter();
  const action = useAction();
  const [draft, setDraft] = useState<PortalAccess["roles"] | null>(null);
  const roles = draft ?? access.roles;
  const empty = grantedRoles.find((r) => !roles[r].length);
  const save = () => void action.run(() => api.put("portal/access", { roles }), t("accessSaved"), () => { setDraft(null); router.refresh(); });
  const scope = (r: PortalRole, s: PortalSection) => (r === "Employee" && s === "training" ? t("ownData") : !manages(r) && own.includes(s) ? t("ownDepartment") : t("yes"));
  const cell = (r: PortalRole, s: PortalSection) => {
    const on = r === "GeneralManager" || roles[r].includes(s);
    if (draft && r !== "GeneralManager" && s !== "users")
      return <div key={r} className="fp-row fp-nw"><Switch on={on} disabled={action.busy} label={`${names(`nav.${s}`)} · ${names(`role.${r}`)}`} onChange={() => setDraft({ ...draft, [r]: toggled(draft[r], s) })} />{on ? <small>{scope(r, s)}</small> : null}</div>;
    return on ? <span key={r} className="fp-yes"><Check className="fp-i" />{scope(r, s)}</span> : <small key={r}>{t("no")}</small>;
  };
  return (
    <Card title={t("who")} sub={t(draft ? "whoEditing" : "whoSub")} act={draft ? null : <Btn k="fp-s" icon={<Pencil className="fp-i" />} onClick={() => setDraft(access.roles)}>{t("editAccess")}</Btn>}>
      <Table h={[t("section"), ...portalRoles.map((r) => names(`role.${r}`))]} r={portalSections.map((s) => [<b key="s">{names(`nav.${s}`)}</b>, ...portalRoles.map((r) => cell(r, s))])} />
      {draft ? (
        <div className="fp-pad">
          {empty ? <p className="fp-err" role="alert">{t("roleEmpty", { role: names(`role.${empty}`) })}</p> : null}
          <div className="fp-row"><Btn k="fp-p" busy={action.busy} disabled={action.busy || Boolean(empty)} onClick={save}>{common("save")}</Btn><Btn disabled={action.busy} onClick={() => setDraft(null)}>{common("cancel")}</Btn></div>
        </div>
      ) : null}
    </Card>
  );
}

// One person's own sections, or their role's again.
function PersonAccess({ user, access, close }: { user: FacilityAccount; access: PortalAccess; close: () => void }) {
  const t = useTranslations("portal.users");
  const names = useTranslations("portal");
  const router = useRouter();
  const [mode, setMode] = useState(user.ownSections ? "own" : "role");
  const [chosen, setChosen] = useState(user.sections);
  const shown = mode === "own" ? chosen : user.role === "GeneralManager" ? [] : access.roles[user.role];
  const form = useForm<FacilityAccount>({ fields: [], draft: false, success: t("accessSaved") });
  return (
    <form className="fp-body" noValidate onSubmit={form.handle(
      async () => (mode === "own" && !chosen.length ? { success: false, statusCode: 422, message: t("personEmpty") } : api.put<FacilityAccount>(`portal/users/${user.id}/access`, { sections: mode === "own" ? chosen : null })),
      () => { close(); router.refresh(); })}>
      <Segment label={t("access")} value={mode} onChange={setMode} options={[["role", t("likeRole", { role: names(`role.${user.role}`) })], ["own", t("own")]]} />
      <fieldset className="fp-f" disabled={mode === "role"}><legend>{t("opens")}</legend>
        <div className="fp-checks">{grantable.map((s) => <label key={s}><input type="checkbox" checked={shown.includes(s)} onChange={() => setChosen(toggled(chosen, s))} />{names(`nav.${s}`)}</label>)}</div>
      </fieldset>
      {manages(user.role) ? null : <p className="fp-hint">{t(user.departmentId ? "scope" : "scopeNone")}</p>}
      <FormFoot busy={form.busy} failure={form.failure} submit={t("saveAccess")} onCancel={close} />
    </form>
  );
}

function Account({ user, departments, access, close }: { user: FacilityAccount | null; departments: Department[]; access: PortalAccess; close: () => void }) {
  const t = useTranslations("portal.users");
  const names = useTranslations("portal");
  const common = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const [role, setRole] = useState<keyof PortalAccess["roles"]>(user && user.role !== "GeneralManager" ? user.role : "Employee");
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
      <div className="fp-f"><b>{t("role")}</b><Segment label={t("role")} value={role} onChange={(r) => setRole(r as typeof role)} options={roles.map((r) => [r, names(`role.${r}`)])} /><p className="fp-hint">{t(role === "DepartmentHead" ? "roleOpensHead" : "roleOpens", { sections: access.roles[role].map((s) => names(`nav.${s}`)).join(locale === "ar" ? "، " : ", ") })}</p></div>
      <FormFoot busy={form.busy} failure={form.failure} submit={user ? common("save") : t("add")} onCancel={close} />
    </form>
  );
}
