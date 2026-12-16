"use client";

import { Check, CircleCheck, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";

import { Alert, Button, Card, Field, StatusBadge, buttonClass } from "@/components/ui";
import { api, type ApiResult } from "@/lib/api";

export type IssueTemplate = { code: string; typeCode: string; name: string; requiresEnrollment: boolean; fields: { key: string; label: string }[] };
type Person = { id: string; fullName: string; idNumberMasked: string };
type Enrollment = { id: string; cohortCode: string; programTitle: string; paymentStatus: string; status: string };

const STEPS = ["data", "review", "send"] as const;

// The prototype's issue journey, cut to what the backend does: numbers, QR and the signed PDF come at approval,
// so the steps are enter the data, check the record, then save or send. One form underneath, so nothing is lost
// moving between steps.
export function IssueForm({ templates }: { templates: IssueTemplate[] }) {
  const t = useTranslations("issue");
  const common = useTranslations("common");
  const router = useRouter();
  const steps = useRef<(HTMLDivElement | null)[]>([]);
  const [step, setStep] = useState(0);
  const [typeCode, setTypeCode] = useState(templates[0]?.typeCode ?? "");
  const [people, setPeople] = useState<Person[] | null>(null);
  const [person, setPerson] = useState<Person | null>(null);
  const [enrollments, setEnrollments] = useState<Enrollment[] | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedDraft, setSavedDraft] = useState<string | null>(null);
  const template = templates.find((x) => x.typeCode === typeCode);
  const enrollment = enrollments?.find((e) => e.id === values.enrollmentId) ?? enrollments?.[0];

  // Mirrors the backend's draft rules: a template issued for a program needs a confirmed payment (blocks);
  // a registration not marked completed only warns.
  const checks = template?.requiresEnrollment
    ? [
        { ok: Boolean(enrollment), label: t("check.enrollment"), value: enrollment?.cohortCode ?? "—", blocks: true },
        { ok: enrollment?.paymentStatus === "Confirmed", label: t("check.paid"), value: enrollment ? t(`payment.${enrollment.paymentStatus}`) : "—", blocks: true },
        { ok: enrollment?.status === "Completed", label: t("check.completed"), value: enrollment ? t.has(`status.${enrollment.status}`) ? t(`status.${enrollment.status}`) : enrollment.status : "—", blocks: false },
      ]
    : [];
  const eligible = checks.every((c) => c.ok || !c.blocks);

  async function find(query: string) {
    if (!query.trim()) return;
    const result = await api.get<{ items: Person[] }>(`people?search=${encodeURIComponent(query.trim())}&pageSize=8`);
    setPeople(result.data?.items ?? []);
  }

  async function pick(p: Person) {
    setPerson(p);
    setPeople(null);
    const result = await api.get<{ items: Enrollment[] }>(`enrollments?personId=${p.id}&pageSize=50`);
    setEnrollments(result.data?.items ?? []);
  }

  function next() {
    // Each step checks its own inputs before moving on; the browser shows the message on the first invalid one.
    const invalid = steps.current[step]?.querySelector<HTMLInputElement>(":invalid");
    if (invalid) return invalid.reportValidity();
    if (step === 0 && !person) return document.getElementById("person-search")?.focus();
    setStep(step + 1);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!person || !template) return;
    const form = new FormData(event.currentTarget);
    const send = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "send";
    setBusy(true);
    setError(null);
    const created = await api.post<{ id: string }>("certificates", {
      templateCode: template.typeCode,
      personId: person.id,
      enrollmentId: form.get("enrollmentId") || null,
      fields: Object.fromEntries(template.fields.map((f) => [f.key, String(form.get(`field.${f.key}`) ?? "")])),
      eligibilityConfirmed: form.get("eligible") === "on",
    });
    const message = (r: ApiResult<unknown>) => Object.values(r.errors ?? {}).flat()[0] ?? r.message ?? common("error");
    if (!created.data) {
      setBusy(false);
      return setError(message(created));
    }
    if (send) {
      const submitted = await api.post(`certificates/${created.data.id}/submit`);
      if (!submitted.success) {
        // The draft is saved; saving again would make a second one, so the form stops here and links to it.
        setBusy(false);
        setSavedDraft(created.data.id);
        return setError(t("sendFailed", { message: message(submitted) }));
      }
    }
    router.push(`/certificates/${created.data.id}`);
  }

  return (
    <>
      <Card>
        <ol className="ai-steps" aria-label={t("title")}>
          {STEPS.map((s, i) => (
            <li key={s} aria-current={i === step ? "step" : undefined} className={`ai-step ai-step-${i < step ? "done" : i === step ? "current" : "todo"}`}>
              <span className="ai-step-dot">{i < step ? <Check className="ai-icon" aria-hidden /> : i + 1}</span>
              <span className="ai-step-label">{t(`step.${s}`)}</span>
            </li>
          ))}
        </ol>
      </Card>

      <div className="split">
        <Card title={t(`step.${STEPS[step]}`)}>
          <form
            onSubmit={save}
            onChange={(e) => {
              const el = e.target as unknown as HTMLInputElement;
              if (el.name) setValues((v) => ({ ...v, [el.name]: el.type === "checkbox" ? String(el.checked) : el.value }));
            }}
            className="stack"
          >
            <div ref={(el) => { steps.current[0] = el; }} hidden={step !== 0} className="stack">
              <label className="ai-field">
                <span className="ai-field-label">{t("template")}</span>
                <select value={typeCode} onChange={(e) => setTypeCode(e.target.value)} className="ai-select">
                  {templates.map((x) => <option key={x.typeCode} value={x.typeCode}>{`${x.code} · ${x.name}`}</option>)}
                </select>
              </label>

              <fieldset className="ai-field" style={{ border: 0, padding: 0, margin: 0 }}>
                <legend className="ai-field-label" style={{ marginBottom: 6 }}>{t("person")}</legend>
                {person ? (
                  <div className="copy-row" style={{ justifyContent: "space-between" }}>
                    <span>{person.fullName} · <bdi className="ai-mono muted small">{person.idNumberMasked}</bdi></span>
                    <Button type="button" variant="outline" size="sm" onClick={() => { setPerson(null); setEnrollments(null); }}>{t("change")}</Button>
                  </div>
                ) : (
                  <>
                    <div className="ai-row" style={{ flexWrap: "nowrap" }}>
                      <input
                        id="person-search"
                        type="search"
                        placeholder={t("search")}
                        aria-label={t("search")}
                        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void find(e.currentTarget.value); } }}
                        className="ai-input"
                      />
                      <Button type="button" variant="navy" onClick={() => void find((document.getElementById("person-search") as HTMLInputElement).value)}>{t("find")}</Button>
                    </div>
                    {people?.length === 0 ? <p className="muted small" style={{ margin: 0 }}>{t("noPeople")}</p> : null}
                    {people?.length ? (
                      <ul className="recent" style={{ margin: 0, padding: 6, listStyle: "none", border: "1px solid var(--line)", borderRadius: "var(--radius-md)" }}>
                        {people.map((p) => (
                          <li key={p.id}>
                            <button type="button" onClick={() => void pick(p)} style={{ width: "100%", boxSizing: "border-box" }}>
                              <span>{p.fullName}</span>
                              <bdi className="ai-mono muted small">{p.idNumberMasked}</bdi>
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </>
                )}
              </fieldset>

              {person && enrollments ? (
                enrollments.length === 0 ? (
                  template?.requiresEnrollment ? <Alert tone="warning">{t("noEnrollments")}</Alert> : null
                ) : (
                  <fieldset className="ai-field" style={{ border: 0, padding: 0, margin: 0 }}>
                    <legend className="ai-field-label" style={{ marginBottom: 6 }}>{t("enrollment")}</legend>
                    {enrollments.map((e, i) => (
                      <label key={e.id} className="ack" style={{ alignItems: "center" }}>
                        <input type="radio" name="enrollmentId" value={e.id} defaultChecked={i === 0} required={template?.requiresEnrollment} />
                        <span style={{ flex: 1 }}>{e.programTitle} · <bdi className="ai-mono small">{e.cohortCode}</bdi></span>
                        <StatusBadge status={e.paymentStatus === "Confirmed" ? "Issued" : e.paymentStatus === "Rejected" ? "Revoked" : "PendingApproval"} label={t(`payment.${e.paymentStatus}`)} />
                      </label>
                    ))}
                  </fieldset>
                )
              ) : null}

              {template?.fields.map((f) => <Field key={`${typeCode}.${f.key}`} name={`field.${f.key}`} label={f.label} hint={t("fieldHint")} required maxLength={500} />)}
            </div>

            <div ref={(el) => { steps.current[1] = el; }} hidden={step !== 1} className="stack">
              {checks.length ? (
                <ul className="checks">
                  {checks.map((c) => (
                    <li key={c.label}>
                      {c.ok ? <CircleCheck className="ai-icon ok" aria-hidden /> : <TriangleAlert className={`ai-icon ${c.blocks ? "no" : "text-suspended"}`} aria-hidden />}
                      <span>{c.label}</span>
                      <span className="v">{c.value}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="muted" style={{ margin: 0 }}>{t("check.noProgram")}</p>}
              {eligible ? <Alert tone="success">{t("check.ok")}</Alert> : <Alert>{t("check.blocked")}</Alert>}
              <label className="ack">
                <input type="checkbox" name="eligible" required />
                {t("eligibility")}
              </label>
            </div>

            <div hidden={step !== 2} className="stack">
              <p className="notice" style={{ margin: 0 }}>{t("sendNote")}</p>
            </div>

            {error ? <Alert>{error}</Alert> : null}
            <div className="panel-actions" style={{ marginTop: 0 }}>
              {step > 0 && !savedDraft ? <Button type="button" variant="outline" onClick={() => setStep(step - 1)}>{common("back")}</Button> : null}
              {savedDraft ? (
                <Link href={`/certificates/${savedDraft}`} className={buttonClass("primary")}>{t("openDraft")}</Link>
              ) : step < 2 ? (
                <Button type="button" onClick={next} disabled={step === 1 && !eligible}>{t(`next.${STEPS[step + 1]}`)}</Button>
              ) : (
                <>
                  <Button type="submit" name="action" value="draft" variant="outline" disabled={busy}>{t("saveDraft")}</Button>
                  <Button type="submit" name="action" value="send" disabled={busy}>{busy ? common("loading") : t("saveAndSend")}</Button>
                </>
              )}
            </div>
          </form>
        </Card>

        <aside aria-label={t("preview")} className="preview-pane">
          <div className="lbl">
            <span>{t("preview")}</span>
            <StatusBadge status="Draft" label={t("previewDraft")} />
          </div>
          <div className="flex aspect-[297/210] flex-col items-center justify-center gap-2 rounded-lg border-4 border-double border-gold bg-surface p-5 text-center shadow-card">
            <span className="text-[13px] tracking-wide text-ink-muted">AIAETAR</span>
            <b className="text-lg text-heading">{template?.name ?? "—"}</b>
            <span className="text-[13px] text-ink-muted">{t("previewAwarded")}</span>
            <b className="text-xl text-navy">{person?.fullName ?? "—"}</b>
            {enrollment ? <span className="text-sm text-ink">{enrollment.programTitle}</span> : null}
            {template?.fields.map((f) => values[`field.${f.key}`] ? <span key={f.key} className="text-sm text-ink">{values[`field.${f.key}`]}</span> : null)}
            <bdi className="mt-1 font-mono text-[12px] text-ink-muted">{`${template?.code ?? ""}-${new Date().getFullYear()}-·····`}</bdi>
          </div>
          <p className="muted small" style={{ margin: 0 }}>{t("previewNote")}</p>
        </aside>
      </div>
    </>
  );
}
