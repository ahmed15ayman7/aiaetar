"use client";

import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useForm } from "@/components/form";
import { AreaField, Btn, Card, Code, DateField, FormFoot, Modal, Page, PickField, Stepper, TextField, useDates, vars } from "@/components/portal/kit";
import { Pager } from "@/components/portal/pager";
import { api } from "@/lib/api";
import { cairoToday, requestKinds, requestStatuses, type FacilityRequest, type Paged } from "@/lib/portal";
import * as rules from "@/lib/rules";

type Kind = FacilityRequest["kind"];

export function RequestsView({ requests, programs, departments, questions, kind }: { requests: Paged<FacilityRequest>; programs: string[]; departments: string[]; questions: string[]; kind?: Kind }) {
  const t = useTranslations("portal.requests");
  const { date } = useDates();
  const [adding, setAdding] = useState<Kind | null>(kind ?? null);
  return (
    <Page section="requests" title={t("title")} sub={t("sub")} act={<Btn k="fp-p" icon={<Plus className="fp-i" />} onClick={() => setAdding("Question")}>{t("new")}</Btn>}>
      <Card title={t("all")}>
        <ul className="fp-list fp-reqs">
          {requests.items.map((r, i) => (
            <li key={r.id} style={vars({ "--n": i })}>
              <div className="fp-grow">
                <b>{r.title}</b><small><Code>{r.number}</Code> · {t(`kind.${r.kind}`)} · {date(r.createdAt)}</small>
                {r.details ? <p className="fp-hint" style={{ whiteSpace: "pre-line" }}>{r.details}</p> : null}
                {r.reply ? <p className="fp-note" style={{ whiteSpace: "pre-line" }}><b>{t("reply")}</b>{r.reply}</p> : null}
              </div>
              <ol className="fp-steps fp-s3" aria-label={t(`status.${r.status}`)}>{requestStatuses.map((s, j) => <li key={s} className={j <= requestStatuses.indexOf(r.status) ? "fp-on" : ""}>{t(`status.${s}`)}</li>)}</ol>
            </li>
          ))}
          {requests.items.length ? null : <li className="fp-empty">{t("empty")}</li>}
        </ul>
        <Pager data={requests} />
      </Card>
      {adding ? <Modal title={t("new")} onClose={() => setAdding(null)}><NewRequest first={adding} programs={programs} departments={departments} questions={questions} close={() => setAdding(null)} /></Modal> : null}
    </Page>
  );
}

function NewRequest({ first, programs, departments, questions, close }: { first: Kind; programs: string[]; departments: string[]; questions: string[]; close: () => void }) {
  const t = useTranslations("portal.requests");
  const router = useRouter();
  const [kind, setKind] = useState<Kind>(first);
  const [count, setCount] = useState(15);
  const [from, setFrom] = useState<string[]>([]);
  // A course already taken is asked for by name; without one the request is written like any other.
  const course = kind === "Training" && programs.length > 0;
  const form = useForm<FacilityRequest>({
    fields: ["title", "details", "program", "start"], draft: false, success: (r) => t("sent", { number: r?.number ?? "" }),
    check: (v): Record<string, rules.RuleError> => (course ? { start: rules.required(v.start) } : { title: rules.first(rules.required(v.title), rules.maxLength(v.title, 200)) }),
  });
  const send = (v: Record<string, string>) => {
    const lines = course ? [t("wantStart", { date: v.start }), from.length ? t("wantDepartments", { departments: from.join("، ") }) : ""] : [];
    return api.post<FacilityRequest>("portal/requests", {
      kind,
      title: course ? t("wantCourse", { program: v.program, count }).slice(0, 200) : v.title.trim(),
      details: [...lines, v.details.trim()].filter(Boolean).join("\n") || null,
    });
  };
  const prefill = kind === "ManualAddition" ? questions.join("\n").slice(0, 2000) : "";
  return (
    <form className="fp-body" noValidate onSubmit={form.handle(send, () => { close(); router.push("/portal/requests"); router.refresh(); })}>
      <PickField label={t("kindLabel")} name="kind" value={kind} onChange={(e) => setKind(e.target.value as Kind)}>{requestKinds.map((k) => <option key={k} value={k}>{t(`kind.${k}`)}</option>)}</PickField>
      {course ? (
        <>
          <PickField label={t("course")} {...form.field("program")}>{programs.map((x) => <option key={x}>{x}</option>)}</PickField>
          <div className="fp-two"><Stepper label={t("count")} name="count" value={count} onChange={setCount} /><DateField label={t("start")} min={cairoToday()} {...form.field("start")} /></div>
          {departments.length ? (
            <fieldset className="fp-f"><legend>{t("departments")}</legend>
              <div className="fp-checks">{departments.map((d) => <label key={d}><input type="checkbox" checked={from.includes(d)} onChange={() => setFrom(from.includes(d) ? from.filter((x) => x !== d) : [...from, d])} />{d}</label>)}</div>
            </fieldset>
          ) : null}
        </>
      ) : <TextField key={kind} label={t("titleLabel")} maxLength={200} defaultValue={["ContractRenewal", "ManualAddition"].includes(kind) ? t(`kind.${kind}`) : ""} {...form.field("title")} />}
      <AreaField key={`d-${kind}`} label={t("details")} maxLength={course ? 1000 : 2000} defaultValue={prefill} {...form.field("details")} />
      <FormFoot busy={form.busy} failure={form.failure} submit={t("send")} onCancel={close} />
    </form>
  );
}
