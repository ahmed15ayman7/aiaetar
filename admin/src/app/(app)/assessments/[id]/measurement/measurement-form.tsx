"use client";

import { Check, ChevronLeft, ChevronRight, FileSearch, Info, Paperclip, Printer, Stamp, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useAction } from "@/components/form";
import { Alert, Button, Field, StatusBadge, buttonClass } from "@/components/ui";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api";
import { firstError } from "@/lib/form-errors";
import { day } from "@/lib/format";
import { itemResults, type Measurement, type Question, type QuestionAnswer } from "@/lib/quality";
import { saveQueue, type SaveState } from "@/lib/save-queue";
import { Section, Steps, Strip, UploadButton, resultClass } from "../form-parts";

const steps = ["questions", "summary", "approval"] as const;
const filters = ["all", "critical", "open", "waiting"] as const;
type Filter = (typeof filters)[number];
// The questions on the screen are picked when the party or the filter is, so one being answered doesn't vanish midway.
type View = { party: number; filter: Filter; positions: number[] };

const isOpen = (q: Question) => q.result === "Partial" || q.result === "Unmet";
const matches: Record<Filter, (q: Question) => boolean> = { all: () => true, critical: (q) => q.priority === "Critical", open: isOpen, waiting: (q) => !q.result };
const colour = { Incomplete: "Incomplete", NotAllowed: "NotReady", PlanMissing: "Conditional", Conditional: "Conditional", Allowed: "Ready" };

// The MQ form: each party's evidence beside quality control's own result, then the decision the results add up to, then
// the closure. Every answer saves itself; the decision is the server's and comes back with each save.
export function MeasurementForm({ initial, manage }: { initial: Measurement; manage: boolean }) {
  const t = useTranslations("assessments.measurement");
  const v = useTranslations("validation");
  const toast = useToast();
  const [m, setM] = useState(initial);
  const [state, setState] = useState<SaveState>("saved");
  const [step, setStep] = useState(initial.closedAt ? 2 : 0);
  const look = (party: number, filter: Filter): View => ({ party, filter, positions: m.parties[party].questions.filter(matches[filter]).map((q) => q.position) });
  const [view, setView] = useState<View>(() => look(0, "all"));
  const [target, setTarget] = useState<number | null>(null);
  const editable = manage && !m.closedAt;
  const path = `assessments/${initial.assessmentId}/measurement`;

  const [queue] = useState(() => saveQueue<Measurement, QuestionAnswer>({
    send: { answers: (answers) => api.put(`${path}/answers`, { answers }) },
    onSaved: (data) => setM((now) => ({ ...now, score: data.score })),
    onRefused: (result) => toast(firstError(result, v("failed")), "error"),
    onState: setState,
  }));
  useEffect(() => {
    const leave = (e: BeforeUnloadEvent) => { if (queue.waiting()) e.preventDefault(); };
    window.addEventListener("beforeunload", leave);
    return () => { window.removeEventListener("beforeunload", leave); void queue.flush(); };
  }, [queue]);

  const answer = (q: Question) => {
    setM((now) => ({ ...now, parties: now.parties.map((p) => ({ ...p, questions: p.questions.map((x) => (x.position === q.position ? q : x)) })) }));
    const { position, evidenceReference, evidenceFileId, result, note, responsible, dueOn } = q;
    queue.answer([{ position, evidenceReference, evidenceFileId, result, note, responsible, dueOn: dueOn || null }]);
  };
  const go = (n: number) => { setTarget(null); setStep(n); window.scrollTo({ top: 0 }); };
  const s = m.score;
  const verdict = { title: t(`verdict.${s.verdict}`), note: t(`verdictNote.${s.verdict}`, { critical: s.criticalOpen, unanswered: s.unanswered, high: s.highWithoutPlan }) };

  return (
    <div className="stack">
      <Strip score={s} gateNames={m.gateNames} open={s.unanswered} verdict={colour[s.verdict]} title={verdict.title} note={verdict.note} progress={t("progress", { done: s.total - s.unanswered, total: s.total })}
        state={editable ? state : null} retry={() => { if (queue.waiting()) void queue.flush(); else window.location.reload(); }} />
      <Steps labels={steps.map((x) => t(`step.${x}`))} step={step} go={go} />

      {step === 0 ? <QuestionsStep m={m} path={path} view={view} show={(party, filter) => { setTarget(null); setView(look(party, filter)); }} target={target} editable={editable} answer={answer} /> : null}
      {step === 1 ? (
        <SummaryStep m={m} verdict={verdict} onPick={(q) => {
          setView(look(m.parties.findIndex((p) => p.questions.some((x) => x.position === q.position)), "all"));
          setTarget(q.position);
          setStep(0);
        }} />
      ) : null}
      {step === 2 ? <ApprovalStep m={m} path={path} manage={manage} before={queue.flush} /> : null}

      <div className="form-bar">
        {step ? <Button type="button" variant="outline" onClick={() => go(step - 1)}><ChevronRight className="ai-icon ltr:-scale-x-100" aria-hidden />{t(`step.${steps[step - 1]}`)}</Button> : <span />}
        {step < 2 ? <Button type="button" onClick={() => go(step + 1)}>{t(`step.${steps[step + 1]}`)}<ChevronLeft className="ai-icon ltr:-scale-x-100" aria-hidden /></Button> : <span />}
      </div>
    </div>
  );
}

function QuestionsStep({ m, path, view, show, target, editable, answer }: {
  m: Measurement; path: string; view: View; show: (party: number, filter: Filter) => void; target: number | null; editable: boolean; answer: (q: Question) => void;
}) {
  const t = useTranslations("assessments.measurement");
  const pane = useRef<HTMLElement>(null);
  const party = m.parties[view.party], score = m.score.parties[view.party];
  // Opened from the treatment plan: straight to the question picked there.
  useEffect(() => { if (target) document.getElementById(`question-${target}`)?.scrollIntoView({ block: "center" }); }, [target]);
  return (
    <div className="fa-two">
      <Section title={t("parties")} sub={t("partiesSub")}>
        <div className="fa-groups mq-parties">
          {m.parties.map((p, i) => {
            const x = m.score.parties[i];
            return (
              <button key={p.party} type="button" aria-current={i === view.party ? "true" : undefined} onClick={() => { show(i, view.filter); if (window.innerWidth <= 1100) pane.current?.scrollIntoView({ block: "start" }); }}>
                <span>{p.name}{p.company ? <small>{p.company}</small> : null}{x.criticalOpen ? <em>{t("criticalOpen", { n: x.criticalOpen })}</em> : null}</span>
                <span className="ai-mono" dir="ltr">{x.answered}/{x.total}</span>
                <span className="meter gold"><i style={{ width: `${(x.answered / x.total) * 100}%` }} /></span>
              </button>
            );
          })}
        </div>
      </Section>
      <section ref={pane} className="ai-card pro-card" style={{ minWidth: 0, scrollMarginTop: 90 }}>
        <div className="pro-h">
          <div><h2>{party.name}</h2><p>{t("partyCount", { total: score.total, critical: score.critical })}</p></div>
          <a href={`/api/backend/${path}/report?party=${party.party}`} target="_blank" rel="noreferrer" className={buttonClass("outline", "sm")}><Printer className="ai-icon" aria-hidden />{t("sheet")}</a>
        </div>
        <div className="ai-row">{filters.map((f) => <button key={f} type="button" className="chip" aria-pressed={view.filter === f} onClick={() => show(view.party, f)}>{t(`filter.${f}`)}</button>)}</div>
        <div>
          {party.questions.filter((q) => view.positions.includes(q.position)).map((q) => <QuestionCard key={q.position} q={q} gate={m.gateNames[q.gate - 1]} editable={editable} answer={answer} />)}
          {view.positions.length ? null : <p className="ai-table-empty">{t("none")}</p>}
        </div>
      </section>
    </div>
  );
}

function QuestionCard({ q, gate, editable, answer }: { q: Question; gate: string; editable: boolean; answer: (q: Question) => void }) {
  const t = useTranslations("assessments.measurement");
  const a = useTranslations("assessments");
  const [reference, setReference] = useState(q.evidenceReference ?? "");
  const [needed, setNeeded] = useState(false);
  // An answer given while the file was uploading is not undone by it.
  const latest = useRef(q);
  useEffect(() => { latest.current = q; }, [q]);
  const errorId = `evidence-error-${q.position}`;
  return (
    <article id={`question-${q.position}`} className="fa-item">
      <div className="fa-item-h mq-h">
        <span className="fa-code">{q.code}</span>
        <div><b>{q.text}</b><small>G{q.gate} · {gate}</small></div>
        <StatusBadge status={q.priority} label={t(`priority.${q.priority}`)} />
      </div>
      <div className="mq-two">
        <div>
          <h3>{t("evidence")}</h3>
          <p><FileSearch className="ai-icon" aria-hidden />{t("required", { evidence: q.requiredEvidence })}</p>
          <div className="ai-row">
            {editable ? (
              <input className="ai-input" maxLength={200} value={reference} placeholder={t("reference")} aria-label={t("referenceFor", { code: q.code })} aria-invalid={needed || undefined} aria-describedby={needed ? errorId : undefined}
                onChange={(e) => {
                  setReference(e.target.value);
                  // "Met" can't stand on nothing: an emptied reference isn't saved until there is another one.
                  const missing = q.result === "Met" && !e.target.value.trim() && !q.evidenceFileId;
                  setNeeded(missing);
                  if (!missing) answer({ ...q, evidenceReference: e.target.value });
                }} />
            ) : q.evidenceReference ? <span>{q.evidenceReference}</span> : null}
            {q.evidenceFileId ? <a className="card-link" href={`/api/backend/files/${q.evidenceFileId}`} target="_blank" rel="noreferrer"><Paperclip className="ai-icon" aria-hidden />{a("openEvidence")}</a> : null}
            {editable ? <UploadButton label={a(q.evidenceFileId ? "replaceEvidence" : "attach")} success={a("evidenceSaved")} onUploaded={(evidenceFileId) => { setNeeded(false); answer({ ...latest.current, evidenceFileId }); }} /> : null}
          </div>
        </div>
        <div>
          <h3>{t("result")}</h3>
          <div className="seg" role="group" aria-label={t("resultFor", { code: q.code })}>
            {itemResults.map((r) => (
              <button key={r} type="button" className={resultClass[r]} disabled={!editable} aria-pressed={q.result === r} onClick={() => {
                const missing = r === "Met" && q.result !== r && !reference.trim() && !q.evidenceFileId;
                setNeeded(missing);
                if (!missing) answer({ ...q, evidenceReference: reference, result: q.result === r ? null : r });
              }}>{t(`results.${r}`)}</button>
            ))}
          </div>
          {needed ? <p id={errorId} role="alert" className="mq-err">{t("evidenceNeeded")}</p> : null}
        </div>
      </div>
      {isOpen(q) || q.result === "NotApplicable" ? (
        editable ? (
          <div className="mq-gap">
            <Field label={t(isOpen(q) ? "missing" : "why")} name={`note-${q.position}`} maxLength={1000} defaultValue={q.note ?? ""} onChange={(e) => answer({ ...q, note: e.target.value })} />
            {isOpen(q) ? (
              <>
                <Field label={t("responsible")} name={`responsible-${q.position}`} maxLength={200} defaultValue={q.responsible ?? ""} onChange={(e) => answer({ ...q, responsible: e.target.value })} />
                <Field label={t("dueOn")} name={`due-${q.position}`} type="date" defaultValue={q.dueOn ?? ""} onChange={(e) => answer({ ...q, dueOn: e.target.value })} />
              </>
            ) : null}
          </div>
        ) : <p className="mq-gap small" style={{ marginBlock: 0 }}>{[q.note, ...(isOpen(q) ? [q.responsible, q.dueOn ? day(q.dueOn) : null] : [])].filter(Boolean).join(" · ")}</p>
      ) : null}
    </article>
  );
}

function SummaryStep({ m, verdict, onPick }: { m: Measurement; verdict: { title: string; note: string }; onPick: (q: Question) => void }) {
  const t = useTranslations("assessments.measurement");
  const s = m.score;
  const questions = m.parties.flatMap((p) => p.questions);
  const open = questions.filter(isOpen);
  const rules = [
    ["critical", questions.every((q) => q.priority !== "Critical" || q.result === "Met" || q.result === "NotApplicable")],
    ["high", s.highWithoutPlan === 0],
    ["answered", s.unanswered === 0],
  ] as const;
  return (
    <>
      <section className="ai-table" aria-label={t("summary")}>
        <div className="ai-table-bar"><h2 className="ai-table-title">{t("summary")}</h2></div>
        <div className="ai-table-scroll">
          <table>
            <thead><tr>{(["party", "questions", "critical", "met", "open", "percent", "decision"] as const).map((k) => <th key={k} scope="col">{t(`table.${k}`)}</th>)}</tr></thead>
            <tbody>
              {m.parties.map((p, i) => {
                const x = s.parties[i];
                return (
                  <tr key={p.party}>
                    <td><b>{p.name}</b></td><td className="ai-mono">{x.total}</td><td className="ai-mono">{x.critical}</td><td className="ai-mono">{x.met}</td><td className="ai-mono">{x.criticalOpen}</td>
                    <td><span className="mq-pct"><span className="meter gold"><i style={{ width: `${x.percent}%` }} /></span><span className="ai-mono">{x.percent}%</span></span></td>
                    <td><StatusBadge status={x.decision} label={t(`decision.${x.decision}`)} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <div className="home-grid">
        <Section title={t("rule.title")} sub={t("rule.sub")}>
          <div className={`fa-verdict ${colour[s.verdict]}`}><b>{verdict.title}</b><span>{verdict.note}</span></div>
          <ul className="checks">
            {rules.map(([k, ok]) => (
              <li key={k}>{ok ? <Check className="ai-icon ok" role="img" aria-label={t("rule.done")} /> : <X className="ai-icon no" role="img" aria-label={t("rule.notYet")} />}<span><b>{t(`rule.${k}`)}</b><small className="muted" style={{ display: "block" }}>{t(`rule.${k}Note`)}</small></span></li>
            ))}
          </ul>
        </Section>
        <Section title={t("plan.title")} sub={t("plan.sub")}>
          {open.length ? (
            <div className="mq-plan">
              {open.map((q) => (
                <button key={q.position} type="button" onClick={() => onPick(q)}>
                  <span className="fa-code">{q.code}</span>
                  <span><b>{q.note?.trim() || t("plan.noNote")}</b><small>{q.responsible?.trim() && q.dueOn ? `${q.responsible} · ${day(q.dueOn)}` : t("plan.noPlan")}</small></span>
                  <StatusBadge status={q.priority} label={t(`priority.${q.priority}`)} />
                </button>
              ))}
            </div>
          ) : <p className="muted small" style={{ margin: 0 }}>{t("plan.empty")}</p>}
        </Section>
      </div>
    </>
  );
}

function ApprovalStep({ m, path, manage, before }: { m: Measurement; path: string; manage: boolean; before: () => Promise<boolean> }) {
  const t = useTranslations("assessments.measurement");
  const router = useRouter();
  const act = useAction();
  const [reopening, setReopening] = useState(false);
  const [copies, setCopies] = useState(() => m.parties.map((p) => p.signedCopyFileId));
  return (
    <>
      <Section title={t("approval.title")} sub={t("approval.sub")}>
        <div className="fa-sign">
          <div>
            <small>{t("approval.quality")}</small>
            {m.closedAt ? <><b>{m.closedBy}</b><StatusBadge status="Approved" label={t("approval.signed", { date: day(m.closedAt) })} /></> : (
              <>
                <StatusBadge status="Pending" label={t(m.score.unanswered ? "approval.incomplete" : "approval.ready")} />
                {manage ? <Button type="button" size="sm" disabled={act.busy || m.score.unanswered > 0} onClick={async () => { if (await before()) await act.run(() => api.post(`${path}/close`), t("approval.closed"), () => router.refresh()); }}><Stamp className="ai-icon" aria-hidden />{t("approval.close")}</Button> : null}
              </>
            )}
          </div>
          {m.parties.map((p, i) => p.party === "All" ? null : (
            <div key={p.party}>
              <small>{p.name}{p.company ? ` · ${p.company}` : ""}</small>
              <StatusBadge status={copies[i] ? "Approved" : "Draft"} label={t(copies[i] ? "approval.copyIn" : "approval.noCopy")} />
              {copies[i] ? <a className="card-link" href={`/api/backend/files/${copies[i]}`} target="_blank" rel="noreferrer"><Paperclip className="ai-icon" aria-hidden />{t("approval.openCopy")}</a> : null}
              {manage && m.closedAt ? (
                <UploadButton label={t(copies[i] ? "approval.replaceCopy" : "approval.upload")} success={null} disabled={act.busy}
                  onUploaded={(fileId) => void act.run(() => api.put(`${path}/signed-copies`, { party: p.party, fileId }), t("approval.copySaved"), () => setCopies((now) => now.map((x, n) => (n === i ? fileId : x))))} />
              ) : null}
            </div>
          ))}
        </div>
        {act.failure ? <Alert>{act.failure}</Alert> : null}
        {manage && m.closedAt ? (
          reopening ? (
            <>
              <Alert tone="warning">{t("approval.reopenNote")}</Alert>
              <div className="ai-row">
                <Button type="button" disabled={act.busy} onClick={() => void act.run(() => api.post(`${path}/reopen`), t("approval.reopened"), () => router.refresh())}>{t("approval.reopenConfirm")}</Button>
                <Button type="button" variant="outline" onClick={() => setReopening(false)}>{t("approval.keep")}</Button>
              </div>
            </>
          ) : <div className="ai-row"><Button type="button" variant="outline" onClick={() => setReopening(true)}>{t("approval.reopen")}</Button></div>
        ) : null}
      </Section>
      <p className="notice" style={{ margin: 0 }}><Info className="ai-icon" aria-hidden />{t("notice")}</p>
    </>
  );
}
