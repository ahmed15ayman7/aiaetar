"use client";

import { AtSign, MapPin, Phone, Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useAction, useForm } from "@/components/form";
import { Btn, Card, Code, Details, FormFoot, LinkBtn, Modal, Page, TextField, useDates } from "@/components/portal/kit";
import { api } from "@/lib/api";
import type { Department, PortalDetails } from "@/lib/portal";
import * as rules from "@/lib/rules";

export function FacilityView({ facility: f, departments }: { facility: PortalDetails; departments: Department[] }) {
  const t = useTranslations("portal.facility");
  const { date } = useDates();
  const router = useRouter();
  const action = useAction();
  const [dialog, setDialog] = useState<"contacts" | "department" | Department | null>(null);
  const remove = (d: Department) => void action.run(() => api.del(`portal/departments/${d.id}`), t("departmentRemoved"), () => { setDialog(null); router.refresh(); });
  return (
    <Page section="facility" title={t("title")} sub={t("sub")}>
      <div className="fp-g32">
        <Card title={t("main")} act={<LinkBtn k="fp-s" href="/portal/requests?new=DetailsChange">{t("askChange")}</LinkBtn>}>
          <Details rows={[
            [t("name"), <b key="n">{f.name}</b>], [t("holding"), f.holding], [t("register"), f.commercialRegister ? <Code key="r">{f.commercialRegister}</Code> : null], [t("activity"), f.activity], [t("sites"), f.sites],
            [t("contract"), f.contractNumber ? <span key="c"><Code>{f.contractNumber}</Code>{f.contractEndsOn ? ` · ${t("until", { date: date(f.contractEndsOn) })}` : ""}</span> : null],
          ]} />
          <p className="fp-note fp-pad-n">{t("mainNote")}</p>
        </Card>
        <div className="fp-col">
          <Card title={t("contact")} act={<Btn k="fp-s" onClick={() => setDialog("contacts")}>{t("edit")}</Btn>}>
            <Details rows={[[t("address"), f.address], [t("email"), f.email ? <Code key="e">{f.email}</Code> : null], [t("phone"), f.phone ? <Code key="p">{f.phone}</Code> : null]]} />
          </Card>
          <Card title={t("departments")} sub={t("departmentsSub")} act={<Btn k="fp-s" icon={<Plus className="fp-i" />} onClick={() => setDialog("department")}>{t("addDepartment")}</Btn>}>
            <ul className="fp-list">
              {departments.map((d) => <li key={d.id}><b className="fp-grow">{d.name}</b><button type="button" className="fp-ib fp-sm" aria-label={t("removeOf", { name: d.name })} onClick={() => setDialog(d)}><Trash2 className="fp-i" /></button></li>)}
              {departments.length ? null : <li className="fp-empty">{t("noDepartments")}</li>}
            </ul>
          </Card>
        </div>
      </div>
      {dialog === "contacts" ? <Modal title={t("contact")} onClose={() => setDialog(null)}><Contacts facility={f} close={() => setDialog(null)} /></Modal>
        : dialog === "department" ? <Modal title={t("addDepartment")} onClose={() => setDialog(null)}><AddDepartment close={() => setDialog(null)} /></Modal>
          : dialog ? (
            <Modal title={t("removeTitle", { name: dialog.name })} onClose={() => setDialog(null)}>
              <div className="fp-body"><p>{t("removeSub")}</p><div className="fp-row fp-foot"><Btn k="fp-p" busy={action.busy} disabled={action.busy} onClick={() => remove(dialog)}>{t("remove")}</Btn></div></div>
            </Modal>
          ) : null}
    </Page>
  );
}

function Contacts({ facility, close }: { facility: PortalDetails; close: () => void }) {
  const t = useTranslations("portal.facility");
  const common = useTranslations("common");
  const router = useRouter();
  const form = useForm<PortalDetails>({
    fields: ["email", "phone", "address"], draft: false, success: t("saved"),
    check: (v) => ({ email: v.email.trim() ? rules.email(v.email) : null, phone: rules.maxLength(v.phone, 32), address: rules.maxLength(v.address, 300) }),
  });
  return (
    <form className="fp-body" noValidate onSubmit={form.handle((v) => api.put("portal/facility/contacts", { email: v.email.trim() || null, phone: v.phone.trim() || null, address: v.address.trim() || null }), () => { close(); router.refresh(); })}>
      <TextField label={t("email")} type="email" dir="ltr" icon={<AtSign className="fp-i" />} defaultValue={facility.email ?? ""} {...form.field("email")} />
      <TextField label={t("phone")} type="tel" dir="ltr" maxLength={32} icon={<Phone className="fp-i" />} defaultValue={facility.phone ?? ""} {...form.field("phone")} />
      <TextField label={t("address")} maxLength={300} icon={<MapPin className="fp-i" />} defaultValue={facility.address ?? ""} {...form.field("address")} />
      <FormFoot busy={form.busy} failure={form.failure} submit={common("save")} onCancel={close} />
    </form>
  );
}

function AddDepartment({ close }: { close: () => void }) {
  const t = useTranslations("portal.facility");
  const router = useRouter();
  const form = useForm<Department>({ fields: ["name", "nameAr"], draft: false, success: t("departmentAdded"), check: (v) => ({ name: rules.first(rules.required(v.name), rules.maxLength(v.name, 120)), nameAr: rules.maxLength(v.nameAr, 120) }) });
  return (
    <form className="fp-body" noValidate onSubmit={form.handle((v) => api.post("portal/departments", { name: v.name.trim(), nameAr: v.nameAr.trim() || null }), () => { close(); router.refresh(); })}>
      <TextField label={t("departmentNameAr")} maxLength={120} dir="rtl" {...form.field("nameAr")} />
      <TextField label={t("departmentName")} maxLength={120} dir="ltr" {...form.field("name")} />
      <FormFoot busy={form.busy} failure={form.failure} submit={t("addDepartment")} onCancel={close} />
    </form>
  );
}
