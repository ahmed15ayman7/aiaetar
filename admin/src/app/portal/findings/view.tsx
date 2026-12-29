"use client";

import { Upload, UserCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useForm } from "@/components/form";
import { HBars, Legend } from "@/components/portal/charts";
import { AreaField, Btn, Card, Code, Details, FileField, FileLink, FormFoot, Late, Modal, Page, Pick, PickField, SearchBox, Segment, Table, Tag, useDates, useNeedsFile } from "@/components/portal/kit";
import { FlowCard } from "@/components/portal/parts";
import { api } from "@/lib/api";
import { manages, plain, type Department, type PortalFinding, type PortalHome, type PortalRole } from "@/lib/portal";
import { findingClasses, findingStatuses } from "@/lib/quality";
import * as rules from "@/lib/rules";

const statusTone = { Open: "bad", AwaitingVerification: "wait", Closed: "ok" } as const;
const classTone = { Major: "bad", Minor: "warn", Observation: "wait", Opportunity: "ok" } as const;
const NONE = "none";

export function FindingsView({ role, findings, departments, months, open }: { role: PortalRole; findings: PortalFinding[]; departments: Department[]; months?: PortalHome["findingMonths"]; open?: string }) {
  const t = useTranslations("portal.findings");
  const names = useTranslations("findings");
  const { date } = useDates();
  const [status, setStatus] = useState("all");
  const [cls, setCls] = useState("");
  const [dep, setDep] = useState("");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState<{ id: string; step: "view" | "fix" | "assign" } | null>(open ? { id: open, step: "view" } : null);
  const manager = manages(role);
  const depName = (f: PortalFinding) => f.department ?? t("unassigned");

  const list = findings.filter((f) => (status === "all" || f.status === status) && (!cls || f.class === cls) && (!dep || (f.departmentId ?? NONE) === dep)
    && plain([f.number, f.evidence, f.requirement, f.itemText, depName(f)].join(" ")).includes(plain(query.trim())));
  const live = findings.filter((f) => f.status !== "Closed");
  const load = [...departments, { id: NONE, name: t("unassigned") }]
    .map((d) => ({ ...d, items: live.filter((f) => (f.departmentId ?? NONE) === d.id) })).filter((d) => d.items.length).sort((a, b) => b.items.length - a.items.length);
  const most = Math.max(1, ...load.map((d) => d.items.length));
  const closed = findings.filter((f) => f.closedAt);
  const average = closed.length ? Math.round(closed.reduce((sum, f) => sum + (Date.parse(f.closedAt!) - Date.parse(f.createdAt)) / 864e5, 0) / closed.length) : null;
  const finding = findings.find((f) => f.id === shown?.id);

  return (
    <Page section="findings" title={manager ? t("title") : t("titleHead")} sub={t("sub")}>
      <div className={manager && months ? "fp-g2" : ""}>
        {months ? <FlowCard months={months} /> : null}
        {manager ? (
          <Card title={t("load")} sub={average === null ? t("loadSub") : `${t("loadSub")} ${t("average", { days: average })}`} table={{ h: [t("department"), t("count")], r: load.map((d) => [d.name, d.items.length]) }}>
            {load.length ? (
              <>
                <HBars id="deps" rows={load.map((d) => {
                  const major = d.items.some((f) => f.class === "Major");
                  return { label: d.name, value: (d.items.length / most) * 100, bad: major, note: d.items.length, tip: `${d.name}|${d.items.length}${major ? `|${t("hasMajor")}` : ""}`, on: dep === d.id, go: () => setDep(dep === d.id ? "" : d.id) };
                })} />
                <Legend items={[["var(--c2)", t("noMajor")], ["var(--bad)", t("hasMajor")]]} />
              </>
            ) : <p className="fp-empty">{t("noneOpen")}</p>}
          </Card>
        ) : null}
      </div>
      <section className="fp-card" aria-label={t("list")}>
        <div className="fp-tools">
          <Segment label={names("statusLabel")} value={status} onChange={setStatus} options={[["all", <>{t("all")} <small>{findings.length}</small></>], ...findingStatuses.map((s): [string, React.ReactNode] => [s, <>{names(`status.${s}`)} <small>{findings.filter((f) => f.status === s).length}</small></>])]} />
          <Pick aria-label={names("classLabel")} value={cls} onChange={(e) => setCls(e.target.value)}><option value="">{t("allClasses")}</option>{findingClasses.map((c) => <option key={c} value={c}>{names(`class.${c}`)}</option>)}</Pick>
          <SearchBox label={t("search")} value={query} onChange={setQuery} />
          {dep ? <Btn k="fp-s" onClick={() => setDep("")}>{load.find((d) => d.id === dep)?.name} ×</Btn> : null}
        </div>
        <Table onRow={(i) => setShown({ id: list[i].id, step: "view" })} empty={findings.length ? t("noMatch") : t("empty")} h={[t("finding"), names("classLabel"), t("department"), names("dueOn"), names("statusLabel"), ""]}
          r={list.map((f) => [
            <span key="t"><b>{f.evidence}</b><small><Code>{f.number}</Code> · <bdi>{f.requirement}</bdi></small></span>,
            <Tag key="c" k={classTone[f.class]}>{names(`class.${f.class}`)}</Tag>, depName(f),
            f.dueOn ? <span key="d">{date(f.dueOn)}{f.status === "Open" ? <><br /><Late iso={f.dueOn} /></> : null}</span> : "—",
            <Tag key="s" k={statusTone[f.status]}>{names(`status.${f.status}`)}</Tag>,
            <Btn key="o" k="fp-s" aria-label={t("openOne", { number: f.number })} onClick={() => setShown({ id: f.id, step: "view" })}>{t("open")}</Btn>,
          ])} />
      </section>
      {finding && shown ? (
        <Modal key={shown.step} sheet title={t(`dialog.${shown.step}`)} onClose={() => setShown(null)}>
          {shown.step === "view" ? <Finding finding={finding} manager={manager} depName={depName(finding)} go={(step) => setShown({ id: finding.id, step })} />
            : shown.step === "fix" ? <Fix finding={finding} close={() => setShown(null)} />
              : <Assign finding={finding} departments={departments} close={() => setShown(null)} />}
        </Modal>
      ) : null}
    </Page>
  );
}

const stepsDone = { Open: 1, AwaitingVerification: 3, Closed: 4 } as const;

function Finding({ finding: f, manager, depName, go }: { finding: PortalFinding; manager: boolean; depName: string; go: (step: "fix" | "assign") => void }) {
  const t = useTranslations("portal.findings");
  const names = useTranslations("findings");
  const { date } = useDates();
  const rows: [string, React.ReactNode][] = [
    [names("requirement"), <bdi key="r">{f.requirement}</bdi>],
    ...(f.itemText ? [[names("item"), f.itemText] as [string, string]] : []),
    [t("department"), depName],
    [names("createdAt"), date(f.createdAt)],
    [names("dueOn"), f.dueOn ? <span key="d">{date(f.dueOn)}{f.status === "Open" ? <> · <Late iso={f.dueOn} /></> : null}</span> : "—"],
    ...(f.departmentNote ? [[t("note"), f.departmentNote] as [string, string]] : []),
    ...(f.resolution ? [[names("resolution"), f.resolution] as [string, string]] : []),
    ...(f.hasFile ? [[t("evidence"), <FileLink key="f" path={`findings/${f.id}/file`}>{names("openProof")}</FileLink>] as [string, React.ReactNode]] : []),
    ...(f.closedAt ? [[names("closedAt"), date(f.closedAt)] as [string, string]] : []),
  ];
  return (
    <div className="fp-body">
      <div className="fp-row"><Code>{f.number}</Code><Tag k={classTone[f.class]}>{names(`class.${f.class}`)}</Tag><Tag k={statusTone[f.status]}>{names(`status.${f.status}`)}</Tag></div>
      <h3 className="fp-big">{f.evidence}</h3>
      <ol className="fp-steps">{(["raised", "sent", "verify", "closed"] as const).map((x, i) => <li key={x} className={i < stepsDone[f.status] ? "fp-on" : ""}>{t(`steps.${x}`)}</li>)}</ol>
      {f.status === "Open" && f.verificationNote ? <p className="fp-note"><b>{t("sentBack")}</b>{f.verificationNote}</p> : null}
      <Details rows={rows} />
      {f.status === "Open" ? (
        <div className="fp-row fp-foot">
          <Btn k="fp-p" icon={<Upload className="fp-i" />} onClick={() => go("fix")}>{t("upload")}</Btn>
          {manager ? <Btn icon={<UserCheck className="fp-i" />} onClick={() => go("assign")}>{t("assign")}</Btn> : null}
        </div>
      ) : f.status === "AwaitingVerification" ? <p className="fp-note">{t("reviewing")}</p> : null}
    </div>
  );
}

function Fix({ finding, close }: { finding: PortalFinding; close: () => void }) {
  const t = useTranslations("portal.findings");
  const names = useTranslations("findings");
  const router = useRouter();
  const needsFile = useNeedsFile();
  const form = useForm<PortalFinding>({ fields: ["resolution", "file"], draft: false, success: t("sent"), check: (v) => ({ resolution: rules.first(rules.required(v.resolution), rules.maxLength(v.resolution, 2000)) }) });
  return (
    <form className="fp-body" noValidate onSubmit={form.handle(async (_, data) => needsFile(data) ?? api.upload(`portal/findings/${finding.id}/resolve`, data), () => { close(); router.refresh(); })}>
      <p className="fp-note"><Code>{finding.number}</Code><br />{finding.evidence}</p>
      <AreaField label={t("what")} {...form.field("resolution")} />
      <FileField label={names("proof")} {...form.field("file")} />
      <FormFoot busy={form.busy} failure={form.failure} submit={t("send")} onCancel={close} />
    </form>
  );
}

function Assign({ finding, departments, close }: { finding: PortalFinding; departments: Department[]; close: () => void }) {
  const t = useTranslations("portal.findings");
  const common = useTranslations("common");
  const router = useRouter();
  const form = useForm<PortalFinding>({ fields: ["departmentId", "note"], draft: false, success: t("assigned"), check: (v) => ({ note: rules.maxLength(v.note, 300) }) });
  return (
    <form className="fp-body" noValidate onSubmit={form.handle((v) => api.put(`portal/findings/${finding.id}/department`, { departmentId: v.departmentId || null, note: v.note.trim() || null }), () => { close(); router.refresh(); })}>
      <p className="fp-note"><Code>{finding.number}</Code><br />{finding.evidence}</p>
      <PickField label={t("department")} defaultValue={finding.departmentId ?? ""} {...form.field("departmentId")}><option value="">{t("unassigned")}</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</PickField>
      <AreaField label={t("noteLabel")} maxLength={300} defaultValue={finding.departmentNote ?? ""} {...form.field("note")} />
      <p className="fp-hint">{t("assignHint")}</p>
      <FormFoot busy={form.busy} failure={form.failure} submit={common("save")} onCancel={close} />
    </form>
  );
}
