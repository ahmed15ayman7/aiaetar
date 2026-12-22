"use client";

import { Check, CheckCheck, ChevronLeft, ChevronRight, Info, MessageSquareText, Paperclip, Plus, ShieldCheck, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { Key } from "@/components/result-key";
import { FormFooter, useAction, useForm } from "@/components/form";
import { useToast } from "@/components/ui/toast";
import { Alert, Button, Card, Field, Select, StatusBadge, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import { firstError } from "@/lib/form-errors";
import { day } from "@/lib/format";
import { assessmentTypes, followUpKinds, itemNumber, itemResults, projectStages, type Assessment, type Item, type PlanRow } from "@/lib/quality";
import * as rules from "@/lib/rules";
import { saveQueue, type Fields, type SaveState } from "@/lib/save-queue";
import { FindingForm } from "../../findings/finding-form";

// What goes to the API, and how the same change looks on the screen.
type Edit = (fields: Fields, shown: Partial<Assessment>) => void;

const steps = ["info", "items", "findings", "gates", "decision"] as const;
const resultClass = { Met: "p", Partial: "l", Unmet: "a", NotApplicable: "n" };
const bars = [["met", "fill-met", "Met"], ["partial", "fill-partial", "Partial"], ["unmet", "fill-unmet", "Unmet"], ["notApplicable", "fill-na", "NotApplicable"]] as const;

// The FAR form in five steps. Every answer and field saves itself; the gates and the verdict are the server's, and come
// back with each save.
export function AssessmentForm({ initial, can }: { initial: Assessment; can: { manage: boolean; approve: boolean } }) {
  const t = useTranslations("assessments");
  const v = useTranslations("validation");
  const toast = useToast();
  const [a, setA] = useState(initial);
  const [state, setState] = useState<SaveState>("saved");
  const [step, setStep] = useState(initial.status !== "Draft" ? 4 : initial.score.unreviewed === initial.score.total ? 0 : 1);
  const [findingFor, setFindingFor] = useState<number | null>(null);
  const editable = can.manage && a.status === "Draft";

  const [queue] = useState(() => saveQueue<Assessment>({
    send: { answers: (items) => api.put(`assessments/${initial.id}/items`, { items }), fields: (fields) => api.put(`assessments/${initial.id}`, fields) },
    // The screen already shows what was typed; only the score is the server's to say.
    onSaved: (data) => setA((now) => ({ ...now, score: data.score })),
    onRefused: (result) => toast(firstError(result, v("failed")), "error"),
    onState: setState,
  }));
  useEffect(() => {
    const leave = (e: BeforeUnloadEvent) => { if (queue.waiting()) e.preventDefault(); };
    window.addEventListener("beforeunload", leave);
    return () => { window.removeEventListener("beforeunload", leave); void queue.flush(); };
  }, [queue]);

  const answer = (items: Item[]) => {
    const changed = new Map(items.map((x) => [x.position, x]));
    setA((now) => ({ ...now, groups: now.groups.map((g) => ({ ...g, items: g.items.map((x) => changed.get(x.position) ?? x) })) }));
    queue.answer(items.map(({ position, result, note, evidenceFileId }) => ({ position, result, note, evidenceFileId })));
  };
  const edit: Edit = (fields, shown) => { setA((now) => ({ ...now, ...shown })); queue.edit(fields); };
  const go = (n: number) => { setStep(n); window.scrollTo({ top: 0 }); };
  const items = a.groups.flatMap((g) => g.items);

  return (
    <div className="stack">
      {a.returnReason && a.status === "Draft" ? <Alert tone="warning">{t("returned", { reason: a.returnReason })}</Alert> : null}
      <Strip a={a} state={editable ? state : null} retry={() => { if (queue.waiting()) void queue.flush(); else window.location.reload(); }} />
      <Card>
        <ol className="ai-steps fa-steps">
          {steps.map((s, i) => (
            <li key={s} className={`ai-step${i < step ? " ai-step-done" : i === step ? " ai-step-current" : ""}`}>
              <button type="button" aria-current={i === step ? "step" : undefined} aria-label={t(`step.${s}`)} onClick={() => go(i)}><span className="ai-step-dot">{i + 1}</span><span className="ai-step-label">{t(`step.${s}`)}</span></button>
            </li>
          ))}
        </ol>
      </Card>

      {step === 0 ? <InfoStep a={a} editable={editable} edit={edit} /> : null}
      {step === 1 ? <ItemsStep a={a} editable={editable} answer={answer} openFindings={(position) => { setFindingFor(position); go(2); }} /> : null}
      {step === 2 ? (
        <FindingsStep a={a} items={items} editable={editable} position={findingFor}
          onOpen={setFindingFor} onAdded={(f) => { setA((now) => ({ ...now, findings: [...now.findings, f] })); setFindingFor(null); }} />
      ) : null}
      {step === 3 ? <GatesStep a={a} editable={editable} manage={can.manage} edit={edit} before={queue.flush} onFollowUps={(followUps) => setA((now) => ({ ...now, followUps }))} /> : null}
      {step === 4 ? <DecisionStep a={a} editable={editable} can={can} edit={edit} before={queue.flush} /> : null}

      <div className="form-bar">
        {step ? <Button type="button" variant="outline" onClick={() => go(step - 1)}><ChevronRight className="ai-icon ltr:-scale-x-100" aria-hidden />{t(`step.${steps[step - 1]}`)}</Button> : <span />}
        {step < 4 ? <Button type="button" onClick={() => go(step + 1)}>{t(`step.${steps[step + 1]}`)}<ChevronLeft className="ai-icon ltr:-scale-x-100" aria-hidden /></Button> : <span />}
      </div>
    </div>
  );
}

function Strip({ a, state, retry }: { a: Assessment; state: SaveState | null; retry: () => void }) {
  const t = useTranslations("assessments");
  const s = a.score, done = s.total - s.unreviewed;
  return (
    <section className="ai-card pro-card" aria-label={t("position")}>
      <div className="fa-strip">
        <div className={`fa-verdict ${s.verdict}`} role="status"><b>{t(`verdict.${s.verdict}`)}</b><span>{t(`verdictNote.${s.verdict}`, { unreviewed: s.unreviewed, critical: s.criticalOpen })}</span></div>
        <div className="stack-rows">
          <div className="ai-row" style={{ justifyContent: "space-between" }}><b>{t("progress", { done, total: s.total })}</b><span className="ai-mono">{Math.round((done / s.total) * 100)}%</span></div>
          <div className="stack-bar" aria-hidden>{bars.map(([k, cls]) => <i key={k} className={cls} style={{ flex: s[k] }} />)}<i className="fill-rest" style={{ flex: s.unreviewed }} /></div>
          <Key items={bars.map(([k, cls, name]) => [cls, `${t(`result.${name}`)} ${s[k]}`])} />
        </div>
        <div className="stack-rows">
          <b>{t("gatesTitle")}</b>
          <div className="fa-gates">{s.gates.map((g, i) => <span key={i} role="img" className={`gate ${g}`} title={`${a.gateNames[i]}: ${t(`gate.${g}`)}`} aria-label={`${a.gateNames[i]}: ${t(`gate.${g}`)}`}>G{i + 1}</span>)}</div>
        </div>
      </div>
      {state ? (
        <p role="status" className="small muted ai-row" style={{ margin: 0 }}>
          {state === "failed" ? <><TriangleAlert className="ai-icon" aria-hidden />{t("saveFailed")}<Button type="button" size="sm" variant="outline" onClick={retry}>{t("retry")}</Button></>
            : <><Check className="ai-icon" aria-hidden />{t(state === "saving" ? "saving" : "autosaved")}</>}
        </p>
      ) : null}
    </section>
  );
}

function Section({ title, sub, end, children }: { title: string; sub?: string; end?: ReactNode; children: ReactNode }) {
  return <section className="ai-card pro-card" style={{ minWidth: 0 }}><div className="pro-h"><div><h2>{title}</h2>{sub ? <p>{sub}</p> : null}</div>{end}</div>{children}</section>;
}

function InfoStep({ a, editable, edit }: { a: Assessment; editable: boolean; edit: Edit }) {
  const t = useTranslations("assessments");
  const v = useTranslations("validation");
  const [auditorError, setAuditorError] = useState<string>();
  const text = (name: "owner" | "operator" | "facilitiesManager") => (
    <Field label={t(name)} name={name} maxLength={200} defaultValue={a[name] ?? ""} onChange={(e) => edit({ [name]: e.target.value }, { [name]: e.target.value })} />
  );
  const areas = (next: Assessment["areas"]) => {
    // An area out of scope is sent only once its reason is written: the API refuses it without one.
    const out = next.filter((x) => x.excludedReason != null);
    const fields = out.every((x) => x.excludedReason!.trim()) ? { excludedAreas: Object.fromEntries(out.map((x) => [x.code, x.excludedReason])) } : {};
    edit(fields, { areas: next });
  };
  return (
    <fieldset disabled={!editable} className="fa-plain">
      <Section title={t("info.title")} sub={t("info.sub")}>
        <div className="form-grid">
          <Select label={t("typeLabel")} name="type" defaultValue={a.type} onChange={(e) => edit({ type: e.target.value }, { type: e.target.value })}>{assessmentTypes.map((x) => <option key={x} value={x}>{t(`type.${x}`)}</option>)}</Select>
          <Select label={t("stageLabel")} name="stage" defaultValue={a.stage} onChange={(e) => edit({ stage: e.target.value }, { stage: e.target.value })}>{projectStages.map((x) => <option key={x} value={x}>{t(`stage.${x}`)}</option>)}</Select>
          <Field label={t("auditDate")} name="auditDate" type="date" required defaultValue={a.auditDate} onChange={(e) => { if (e.target.value) edit({ auditDate: e.target.value }, { auditDate: e.target.value }); }} />
          <Field label={t("leadAuditor")} name="leadAuditor" required maxLength={200} defaultValue={a.leadAuditor} error={auditorError}
            onChange={(e) => { const x = e.target.value; setAuditorError(x.trim() ? undefined : v("required")); if (x.trim()) edit({ leadAuditor: x }, { leadAuditor: x }); }} />
          <Field label={t("revision")} name="revision" type="number" min={0} max={99} dir="ltr" defaultValue={a.revision}
            onChange={(e) => { const n = e.target.valueAsNumber; if (Number.isInteger(n) && n >= 0 && n <= 99) edit({ revision: n }, { revision: n }); }} />
        </div>
      </Section>
      <Section title={t("parties.title")} sub={t("parties.sub")}><div className="form-grid">{text("owner")}{text("operator")}{text("facilitiesManager")}</div></Section>
      <Section title={t("standards.title")} sub={t("standards.sub")}>
        <div className="ai-row">
          {a.standards.map((x) => (
            <button key={x.code} type="button" className="chip" aria-pressed={x.applies} onClick={() => {
              const next = a.standards.map((s) => (s.code === x.code ? { ...s, applies: !s.applies } : s));
              edit({ standards: next.filter((s) => s.applies).map((s) => s.code) }, { standards: next });
            }}>{x.name}</button>
          ))}
        </div>
      </Section>
      <Section title={t("areas.title")} sub={t("areas.sub")}>
        <div className="ai-row">
          {a.areas.map((x) => <button key={x.code} type="button" className="chip" aria-pressed={x.excludedReason == null} onClick={() => areas(a.areas.map((y) => (y.code === x.code ? { ...y, excludedReason: y.excludedReason == null ? "" : null } : y)))}>{x.name}</button>)}
        </div>
        {a.areas.filter((x) => x.excludedReason != null).map((x) => (
          <Field key={x.code} label={t("areas.reason", { area: x.name })} name={`area-${x.code}`} required maxLength={300} defaultValue={x.excludedReason ?? ""} error={x.excludedReason?.trim() ? undefined : t("areas.reasonRequired")}
            onChange={(e) => areas(a.areas.map((y) => (y.code === x.code ? { ...y, excludedReason: e.target.value } : y)))} />
        ))}
      </Section>
    </fieldset>
  );
}

function ItemsStep({ a, editable, answer, openFindings }: { a: Assessment; editable: boolean; answer: (items: Item[]) => void; openFindings: (position: number) => void }) {
  const t = useTranslations("assessments");
  const [group, setGroup] = useState(() => Math.max(0, a.groups.findIndex((g) => g.items.some((x) => !x.result))));
  const pane = useRef<HTMLElement>(null);
  const g = a.groups[group];
  const left = g.items.filter((x) => !x.result);
  return (
    <div className="fa-two">
      <Section title={t("groups")} sub={t("groupsSub", { items: a.score.total, groups: a.groups.length })}>
        <div className="fa-groups">
          {a.groups.map((x, i) => {
            const done = x.items.filter((y) => y.result).length;
            return (
              <button key={x.name} type="button" aria-current={i === group ? "true" : undefined} onClick={() => { setGroup(i); if (window.innerWidth <= 1100) pane.current?.scrollIntoView({ block: "start" }); }}>
                <span className="ai-mono">{i + 1}</span>
                <span>{x.name}{x.items.some((y) => y.critical && (y.result === "Partial" || y.result === "Unmet")) ? <em>{t("critical")}</em> : null}</span>
                <span className="ai-mono" dir="ltr">{done}/{x.items.length}</span>
                <span className="meter gold"><i style={{ width: `${(done / x.items.length) * 100}%` }} /></span>
              </button>
            );
          })}
        </div>
      </Section>
      <section ref={pane} className="ai-card pro-card" style={{ minWidth: 0, scrollMarginTop: 90 }}>
        <div className="pro-h">
          <div><h2>{g.name}</h2><p>{t("itemRange", { from: itemNumber(g.items[0].position), to: itemNumber(g.items[g.items.length - 1].position) })}</p></div>
          {editable && left.length ? <Button type="button" variant="outline" size="sm" onClick={() => answer(left.map((x) => ({ ...x, result: "Met" })))}><CheckCheck className="ai-icon" aria-hidden />{t("restMet")}</Button> : null}
        </div>
        <div>{g.items.map((x) => <ItemRow key={x.position} x={x} a={a} editable={editable} answer={(y) => answer([y])} openFindings={() => openFindings(x.position)} />)}</div>
      </section>
    </div>
  );
}

function ItemRow({ x, a, editable, answer, openFindings }: { x: Item; a: Assessment; editable: boolean; answer: (item: Item) => void; openFindings: () => void }) {
  const t = useTranslations("assessments");
  const f = useTranslations("findings");
  const [noting, setNoting] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const uploading = useAction();
  // An answer given while the file was uploading is not undone by it.
  const latest = useRef(x);
  useEffect(() => { latest.current = x; }, [x]);
  const recorded = a.findings.filter((y) => y.itemPosition === x.position);
  const needsNote = x.critical && x.result === "NotApplicable";
  return (
    <div className="fa-item">
      <div className="fa-item-h">
        <span className="fa-code">{itemNumber(x.position)}</span>
        <div><b>{x.text}</b><small>{t("party", { party: x.party })}</small></div>
        {x.critical ? <span className="fa-crit">{t("criticalItem")}</span> : null}
      </div>
      <div className="fa-item-f">
        <div className="seg" role="group" aria-label={t("resultFor", { item: itemNumber(x.position) })}>
          {itemResults.map((r) => <button key={r} type="button" className={resultClass[r]} disabled={!editable} aria-pressed={x.result === r} onClick={() => answer({ ...x, result: x.result === r ? null : r })}>{t(`result.${r}`)}</button>)}
        </div>
        {x.evidenceFileId ? <a className="card-link" href={`/api/backend/files/${x.evidenceFileId}`} target="_blank" rel="noreferrer"><Paperclip className="ai-icon" aria-hidden />{t("openEvidence")}</a> : null}
        {editable ? (
          <>
            <input ref={file} type="file" hidden accept="application/pdf,image/png,image/jpeg,image/webp" onChange={(e) => {
              const picked = e.target.files?.[0];
              e.target.value = "";
              if (!picked) return;
              const form = new FormData();
              form.append("file", picked);
              void uploading.run(() => api.upload<{ id: string }>("assessments/files", form), t("evidenceSaved"), (d) => { if (d) answer({ ...latest.current, evidenceFileId: d.id }); });
            }} />
            <Button type="button" variant="ghost" size="sm" disabled={uploading.busy} onClick={() => file.current?.click()}><Paperclip className="ai-icon" aria-hidden />{t(uploading.busy ? "saving" : x.evidenceFileId ? "replaceEvidence" : "attach")}</Button>
            {x.note || noting || needsNote ? null : <Button type="button" variant="ghost" size="sm" onClick={() => setNoting(true)}><MessageSquareText className="ai-icon" aria-hidden />{t("note")}</Button>}
          </>
        ) : null}
      </div>
      {x.note || noting || needsNote ? (
        editable ? (
          <div className="fa-item-f"><div style={{ flex: 1, minWidth: 0 }}>
            <Textarea label={t("note")} name={`note-${x.position}`} rows={2} maxLength={1000} required={needsNote} hint={needsNote ? t("reasonHint") : undefined} defaultValue={x.note ?? ""} onChange={(e) => answer({ ...x, note: e.target.value })} />
          </div></div>
        ) : x.note ? <p className="fa-item-f small" style={{ marginBlock: 0, whiteSpace: "pre-line" }}>{x.note}</p> : null
      ) : null}
      {x.result === "Unmet" || recorded.length ? (
        <div className="fa-ncr">
          <span>{recorded.length ? recorded.map((y) => <span key={y.id}>{t("recordedOn")} <Link href={`/findings/${y.id}`} className="ai-mono underline" dir="ltr">{y.number}</Link> · {f(`class.${y.class}`)} </span>) : t("needsFinding")}</span>
          {editable && !recorded.length ? <Button type="button" variant="outline" size="sm" onClick={openFindings}>{f("new")}</Button> : null}
        </div>
      ) : null}
    </div>
  );
}

function FindingsStep({ a, items, editable, position, onOpen, onAdded }: {
  a: Assessment; items: Item[]; editable: boolean; position: number | null; onOpen: (position: number | null) => void; onAdded: (finding: Assessment["findings"][number]) => void;
}) {
  const t = useTranslations("assessments");
  const f = useTranslations("findings");
  // 0 opens the form for a finding on no item in particular.
  return (
    <>
      {editable && position !== null ? (
        <Card title={f("new")}>
          <FindingForm key={position} assessment={{ id: a.id, facilityId: a.facilityId, items, position: position || undefined }} onDone={onAdded} onCancel={() => onOpen(null)} />
        </Card>
      ) : null}
      <section className="ai-table" aria-label={t("step.findings")}>
        <div className="ai-table-bar">
          <h2 className="ai-table-title">{t("findingsTitle")}<span className="ai-table-n ai-mono">{a.findings.length}</span></h2>
          {editable && position === null ? <Button type="button" size="sm" onClick={() => onOpen(0)}><Plus className="ai-icon" aria-hidden />{f("new")}</Button> : null}
        </div>
        {a.findings.length ? (
          <div className="ai-table-scroll">
            <table>
              <thead><tr>{["number", "item", "classLabel", "requirement", "evidence", "responsible", "dueOn", "statusLabel"].map((k) => <th key={k} scope="col">{f(k)}</th>)}</tr></thead>
              <tbody>
                {a.findings.map((x) => (
                  <tr key={x.id}>
                    <td><Link href={`/findings/${x.id}`} className="ai-mono underline" dir="ltr">{x.number}</Link></td>
                    <td className="ai-mono">{x.itemPosition ? itemNumber(x.itemPosition) : "—"}</td>
                    <td><StatusBadge status={x.class} label={f(`class.${x.class}`)} /></td>
                    <td>{x.requirement}</td><td>{x.evidence}</td><td>{x.responsible}</td>
                    <td className="ai-mono">{day(x.dueOn)}</td>
                    <td><StatusBadge status={x.status} label={f(`status.${x.status}`)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="ai-table-empty">{f("empty")}</p>}
      </section>
      <p className="notice" style={{ margin: 0 }}><ShieldCheck className="ai-icon" aria-hidden />{t("closingRule")}</p>
    </>
  );
}

function GatesStep({ a, editable, manage, edit, before, onFollowUps }: {
  a: Assessment; editable: boolean; manage: boolean; edit: Edit; before: () => Promise<boolean>; onFollowUps: (rows: Assessment["followUps"]) => void;
}) {
  const t = useTranslations("assessments");
  const row = (position: number, change: Partial<PlanRow>) => {
    const plan = a.plan.map((x) => (x.position === position ? { ...x, ...change } : x));
    edit({ plan: plan.map(({ position, responsible, dueOn }) => ({ position, responsible, dueOn: dueOn || null })) }, { plan });
  };
  const done = useAction();
  return (
    <>
      <div className="home-grid">
        <Section title={t("gatesTitle")} sub={t("gatesSub")}>
          <ul className="checks">
            {a.gateNames.map((name, i) => <li key={i} style={{ justifyContent: "space-between" }}><span><b className="ai-mono">G{i + 1}</b> · {name}</span><StatusBadge status={a.score.gates[i]} label={t(`gate.${a.score.gates[i]}`)} /></li>)}
          </ul>
        </Section>
        <Section title={t("followUps.title")} sub={t("followUps.sub")}>
          {a.followUps.length ? (
            <div>
              {a.followUps.map((x) => (
                <div key={x.id} className="list-row">
                  <span><b>{t(`followUps.${x.kind}`)}</b> · <span className="ai-mono">{day(x.dueOn)}</span>{x.note ? <small className="muted" style={{ display: "block" }}>{x.note}</small> : null}</span>
                  {x.doneAt ? <StatusBadge status="Completed" label={t("followUps.done")} /> : manage ? (
                    <Button type="button" size="sm" variant="outline" disabled={done.busy} onClick={async () => { if (await before()) await done.run(() => api.post<Assessment>(`assessments/${a.id}/follow-ups/${x.id}/done`), t("followUps.marked"), (d) => { if (d) onFollowUps(d.followUps); }); }}>{t("followUps.markDone")}</Button>
                  ) : null}
                </div>
              ))}
            </div>
          ) : <p className="muted small" style={{ margin: 0 }}>{t("followUps.empty")}</p>}
          {done.failure ? <Alert>{done.failure}</Alert> : null}
          {manage ? <FollowUpForm id={a.id} before={before} onAdded={(d) => onFollowUps(d.followUps)} /> : null}
        </Section>
      </div>
      <section className="ai-table" aria-label={t("plan.title")}>
        <div className="ai-table-bar"><h2 className="ai-table-title">{t("plan.title")}</h2></div>
        <div className="ai-table-scroll">
          <table>
            <thead><tr>{["action", "responsible", "dueOn", "priority"].map((k) => <th key={k} scope="col">{t(`plan.${k}`)}</th>)}</tr></thead>
            <tbody>
              {a.plan.map((x) => (
                <tr key={x.position}>
                  <td>{x.action}</td>
                  <td>{editable ? <input className="ai-input" style={{ minWidth: 170 }} maxLength={200} aria-label={`${t("plan.responsible")}: ${x.action}`} defaultValue={x.responsible} onChange={(e) => row(x.position, { responsible: e.target.value })} /> : x.responsible}</td>
                  <td>{editable ? <input className="ai-input ai-mono" type="date" aria-label={`${t("plan.dueOn")}: ${x.action}`} defaultValue={x.dueOn ?? ""} onChange={(e) => row(x.position, { dueOn: e.target.value })} /> : <span className="ai-mono">{day(x.dueOn)}</span>}</td>
                  <td><StatusBadge status={x.critical ? "Major" : "Minor"} label={t(x.critical ? "plan.critical" : "plan.high")} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function FollowUpForm({ id, before, onAdded }: { id: string; before: () => Promise<boolean>; onAdded: (a: Assessment) => void }) {
  const t = useTranslations("assessments.followUps");
  const [key, setKey] = useState(0);
  const form = useForm<Assessment>({
    fields: ["kind", "dueOn", "note"],
    check: (v) => ({ dueOn: rules.required(v.dueOn), note: rules.maxLength(v.note, 500) }),
    success: t("added"),
    draft: false,
  });
  return (
    <form key={key} className="flex flex-col gap-3" noValidate onSubmit={form.handle(async (v) => ((await before()) ? api.post<Assessment>(`assessments/${id}/follow-ups`, v) : null), (d) => { if (d) { onAdded(d); setKey(key + 1); } })}>
      <div className="form-grid">
        <Select label={t("kind")} {...form.field("kind")}>{followUpKinds.map((x) => <option key={x} value={x}>{t(x)}</option>)}</Select>
        <Field label={t("dueOn")} type="date" required {...form.field("dueOn")} />
        <Field label={t("note")} maxLength={500} className="span-2" {...form.field("note")} />
      </div>
      <FormFooter form={form} submit={t("add")} />
    </form>
  );
}

function DecisionStep({ a, editable, can, edit, before }: {
  a: Assessment; editable: boolean; can: { manage: boolean; approve: boolean }; edit: Edit; before: () => Promise<boolean>;
}) {
  const t = useTranslations("assessments");
  const router = useRouter();
  const act = useAction();
  const [returning, setReturning] = useState(false);
  const reviewing = a.status === "PendingReview" && can.manage && !a.callerIsAuditor;
  const approving = a.status === "PendingApproval" && can.approve && !a.callerIsAuditor;
  const waitingOn = a.signatures.findIndex((x) => !x.at);
  const refresh = () => router.refresh();
  return (
    <>
      <Section title={t("decision.title")} sub={t("decision.sub")}>
        <div className={`fa-verdict ${a.score.verdict}`}><b>{t(`verdict.${a.score.verdict}`)}</b><span>{t(`verdictNote.${a.score.verdict}`, { unreviewed: a.score.unreviewed, critical: a.score.criticalOpen })}</span></div>
        {editable
          ? <Textarea label={t("decision.conclusion")} name="conclusion" rows={4} maxLength={4000} defaultValue={a.conclusion ?? ""} onChange={(e) => edit({ conclusion: e.target.value }, { conclusion: e.target.value })} />
          : a.conclusion ? <p style={{ margin: 0, whiteSpace: "pre-line" }}>{a.conclusion}</p> : null}
      </Section>
      <Section title={t("signatures.title")} sub={t("signatures.sub")}>
        <div className="fa-sign">
          {a.signatures.map((x, i) => (
            <div key={x.role}>
              <small>{t(`signatures.${x.role}`)}</small>
              {x.at ? <><b>{x.name}</b><StatusBadge status="Approved" label={t("signatures.signed", { date: day(x.at) })} /></> : <StatusBadge status={i === waitingOn ? "Pending" : "Draft"} label={t(i === waitingOn ? "signatures.waiting" : "signatures.later")} />}
            </div>
          ))}
        </div>
        {a.status !== "Draft" && a.status !== "Approved" && a.callerIsAuditor ? <Alert tone="info">{t("decision.self")}</Alert> : null}
        {act.failure ? <Alert>{act.failure}</Alert> : null}
        <div className="ai-row">
          {editable ? <Button type="button" disabled={act.busy} onClick={async () => { if (await before()) await act.run(() => api.post(`assessments/${a.id}/submit`), t("decision.submitted"), refresh); }}>{t("decision.submit")}</Button> : null}
          {reviewing ? <Button type="button" disabled={act.busy} onClick={() => void act.run(() => api.post(`assessments/${a.id}/review`), t("decision.reviewed"), refresh)}>{t("decision.review")}</Button> : null}
          {can.manage && (reviewing || approving) ? <Button type="button" variant="outline" aria-expanded={returning} onClick={() => setReturning(!returning)}>{t("decision.return")}</Button> : null}
        </div>
        {returning ? <OneField path={`assessments/${a.id}/return`} field="reason" label={t("decision.reason")} submit={t("decision.return")} success={t("decision.returnedDone")} danger /> : null}
        {approving && !returning ? <OneField path={`assessments/${a.id}/approve`} field="twoFactorCode" label={t("decision.code")} submit={t("decision.approve")} success={t("decision.approved")} /> : null}
      </Section>
      <p className="notice" style={{ margin: 0 }}><Info className="ai-icon" aria-hidden />{t("notCertificate")}</p>
    </>
  );
}

function OneField({ path, field, label, submit, success, danger }: { path: string; field: "reason" | "twoFactorCode"; label: string; submit: string; success: string; danger?: boolean }) {
  const router = useRouter();
  const code = field === "twoFactorCode";
  const form = useForm<unknown>({
    fields: [field], success, draft: false,
    check: (v) => ({ [field]: code ? rules.twoFactorCode(v[field]) : rules.first(rules.required(v[field]), rules.maxLength(v[field], 500)) }),
  });
  return (
    <form className="flex max-w-xl flex-col gap-3" noValidate onSubmit={form.handle((v) => api.post(path, { [field]: v[field] }), () => router.refresh())}>
      <Field label={label} required {...(code ? { inputMode: "numeric" as const, autoComplete: "one-time-code", dir: "ltr" } : { maxLength: 500 })} {...form.field(field)} />
      <FormFooter form={form} submit={submit} variant={danger ? "danger" : "primary"} />
    </form>
  );
}
