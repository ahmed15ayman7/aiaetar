"use client";

import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useAction } from "@/components/form";
import { Avatar, Card, Code, LinkBtn, Page, Pick, SearchBox, Table, Tag, useDates, useFirst, vars } from "@/components/portal/kit";
import { api } from "@/lib/api";
import { competence, manages, plain, type Department, type PortalRole, type PortalTraining } from "@/lib/portal";

const cohortTone: Record<string, string> = { Planned: "wait", Open: "wait", InProgress: "warn", Completed: "ok", Cancelled: "" };

export function TrainingView({ role, training, departments, search }: { role: PortalRole; training: PortalTraining; departments: Department[]; search: string }) {
  const t = useTranslations("portal.training");
  const { date } = useDates();
  const router = useRouter();
  const action = useAction();
  const first = useFirst("heat");
  const [dep, setDep] = useState("");
  const [query, setQuery] = useState(search);
  const { cohorts, trainees } = training;
  const cohortOf = new Map(cohorts.map((c) => [c.id, c]));
  const status = (s: "Registered" | "Completed") => <Tag k={s === "Completed" ? "ok" : "wait"}>{t(`trainee.${s}`)}</Tag>;

  if (role === "Employee") {
    return (
      <Page section="training" title={t("mine")} sub={t("mineSub")}>
        <Card title={t("myCourses")}>
          <Table empty={t("noneMine")} h={[t("course"), t("dates"), t("status")]} r={trainees.map((x) => {
            const c = cohortOf.get(x.cohortId);
            return [<b key="p">{c?.program}</b>, c ? `${date(c.startDate)} – ${date(c.endDate)}` : "—", <span key="s">{status(x.status)}</span>];
          })} />
        </Card>
      </Page>
    );
  }

  const manager = manages(role);
  const depName = (id?: string | null) => departments.find((d) => d.id === id)?.name ?? t("noDepartment");
  const map = competence(training, departments);
  const list = trainees.filter((x) => (!dep || (x.departmentId ?? "none") === dep) && plain(x.name).includes(plain(query.trim())));
  const move = (enrollment: string, departmentId: string) => void action.run(() => api.put(`portal/training/${enrollment}/department`, { departmentId: departmentId || null }), t("moved"), () => router.refresh());

  return (
    <Page section="training" title={t("title")} sub={manager ? t("sub") : t("subHead")} act={manager ? <LinkBtn href="/portal/requests?new=Training" k="fp-p" icon={<Plus className="fp-i" />}>{t("request")}</LinkBtn> : null}>
      <Card title={t("map")} sub={t("mapSub")}>
        {map.rows.length ? (
          <div className="fp-heat-w" tabIndex={0} role="region" aria-label={t("map")}>
            <table className={`fp-heat${first ? " fp-first" : ""}`}>
              <thead><tr><th scope="col">{t("department")}</th>{map.programs.map((x) => <th key={x} scope="col">{x}</th>)}</tr></thead>
              <tbody>
                {map.rows.map((r, i) => (
                  <tr key={r.department.id}>
                    <th scope="row">{r.department.name}</th>
                    {r.cells.map((c, j) => {
                      const share = c ? Math.round((c.done / c.all) * 100) : 0;
                      const high = share >= 70;
                      return (
                        <td key={map.programs[j]}>
                          {c ? <span tabIndex={0} className={high ? "fp-hi" : ""} style={vars({ "--v": `${(high ? 40 : 8) + share * 0.6}%`, "--n": i * 4 + j })} data-tip={`${r.department.name}|${map.programs[j]}|${t("doneOf", { done: c.done, all: c.all })}`}>{share}%</span>
                            : <span className="fp-none">{t("nobody")}</span>}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="fp-empty">{t("noMap")}</p>}
      </Card>
      {manager ? (
        <Card title={t("courses")}>
          <Table empty={t("noCourses")} h={[t("course"), t("dates"), t("finished"), t("status")]} r={cohorts.map((c) => {
            const people = trainees.filter((x) => x.cohortId === c.id);
            const done = people.filter((x) => x.status === "Completed").length;
            return [
              <span key="p"><b>{c.program}</b><small><Code>{c.code}</Code>{c.location ? ` · ${c.location}` : ""}</small></span>,
              <span key="d">{date(c.startDate)}<small>{t("to", { date: date(c.endDate) })}</small></span>,
              <span key="f">{t("doneOf", { done, all: people.length })}<span className="fp-bar"><i style={{ width: `${people.length ? (done / people.length) * 100 : 0}%`, background: "var(--c1)" }} /></span></span>,
              <Tag key="s" k={cohortTone[c.status]}>{t(`cohort.${c.status}`)}</Tag>,
            ];
          })} />
        </Card>
      ) : null}
      <section className="fp-card">
        <header><div><h2>{t("trainees")}</h2>{manager ? <p>{t("traineesSub")}</p> : null}</div></header>
        <div className="fp-tools">
          {manager ? <Pick aria-label={t("department")} value={dep} onChange={(e) => setDep(e.target.value)}><option value="">{t("allDepartments")}</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}<option value="none">{t("noDepartment")}</option></Pick> : null}
          <SearchBox label={t("search")} value={query} onChange={setQuery} />
        </div>
        <Table empty={trainees.length ? t("noMatch") : t("noTrainees")} h={[t("employee"), t("department"), t("course"), t("status")]} r={list.map((x) => [
          <div key="n" className="fp-row fp-nw"><Avatar name={x.name} /><b>{x.name}</b></div>,
          manager ? <Pick key="d" small aria-label={t("departmentOf", { name: x.name })} value={x.departmentId ?? ""} disabled={action.busy} onChange={(e) => move(x.id, e.target.value)}><option value="">{t("noDepartment")}</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</Pick> : depName(x.departmentId),
          cohortOf.get(x.cohortId)?.program ?? "—",
          <span key="s">{status(x.status)}</span>,
        ])} />
      </section>
    </Page>
  );
}
