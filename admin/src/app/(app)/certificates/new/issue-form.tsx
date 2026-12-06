"use client";

import { CircleCheck, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";

import { Alert, Button, Card, Field, StatusBadge, buttonClass } from "@/components/ui";
import { api, type ApiResult } from "@/lib/api";

export type IssueTemplate = { code: string; typeCode: string; name: string; requiresEnrollment: boolean; fields: { key: string; label: string }[] };
type Person = { id: string; fullName: string; idNumberMasked: string };
type Enrollment = { id: string; cohortCode: string; programTitle: string; paymentStatus: string; status: string };

const selectClass = "h-11 rounded-md border border-line-strong bg-surface px-3 text-[15px] text-ink";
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
    <div className="flex flex-col gap-6">
      <Card>
        <ol className="flex flex-wrap gap-2 text-sm">
          {STEPS.map((s, i) => (
            <li key={s} aria-current={i === step ? "step" : undefined} className={`flex items-center gap-2 rounded-full px-3 py-1 ${i === step ? "bg-navy text-on-navy" : i < step ? "bg-gold-pale text-navy" : "bg-surface-sunken text-ink-muted"}`}>
              <span className="font-mono">{i < step ? "✓" : i + 1}</span>
              {t(`step.${s}`)}
            </li>
          ))}
        </ol>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Card title={t(`step.${STEPS[step]}`)}>
          <form
            onSubmit={save}
            onChange={(e) => {
              const el = e.target as unknown as HTMLInputElement;
              if (el.name) setValues((v) => ({ ...v, [el.name]: el.type === "checkbox" ? String(el.checked) : el.value }));
            }}
            className="flex flex-col gap-5"
          >
            <div ref={(el) => { steps.current[0] = el; }} hidden={step !== 0} className="flex flex-col gap-5">
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-ink">{t("template")}</span>
                <select value={typeCode} onChange={(e) => setTypeCode(e.target.value)} className={selectClass}>
                  {templates.map((x) => <option key={x.typeCode} value={x.typeCode}>{`${x.code} · ${x.name}`}</option>)}
                </select>
              </label>

              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1.5 text-sm font-semibold text-ink">{t("person")}</legend>
                {person ? (
                  <div className="flex items-center justify-between gap-3 rounded-md bg-surface-sunken px-3 py-2">
                    <span>{person.fullName} · <bdi className="font-mono text-[13px] text-ink-muted">{person.idNumberMasked}</bdi></span>
                    <Button type="button" variant="outline" onClick={() => { setPerson(null); setEnrollments(null); }}>{t("change")}</Button>
                  </div>
                ) : (
                  <>
                    <div className="flex gap-2">
                      <input
                        id="person-search"
                        type="search"
                        placeholder={t("search")}
                        aria-label={t("search")}
                        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void find(e.currentTarget.value); } }}
                        className="h-11 flex-1 rounded-md border border-line-strong bg-surface px-3 text-[15px] text-ink placeholder:text-ink-muted"
                      />
                      <Button type="button" variant="navy" onClick={() => void find((document.getElementById("person-search") as HTMLInputElement).value)}>{t("find")}</Button>
                    </div>
                    {people?.length === 0 ? <p className="text-sm text-ink-muted">{t("noPeople")}</p> : null}
                    {people?.length ? (
                      <ul className="flex flex-col divide-y divide-line rounded-md border border-line">
                        {people.map((p) => (
                          <li key={p.id}>
                            <button type="button" onClick={() => void pick(p)} className="flex w-full justify-between gap-3 px-3 py-2 text-start hover:bg-surface-sunken">
                              <span>{p.fullName}</span>
                              <bdi className="font-mono text-[13px] text-ink-muted">{p.idNumberMasked}</bdi>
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
                  <fieldset className="flex flex-col gap-2">
                    <legend className="mb-1.5 text-sm font-semibold text-ink">{t("enrollment")}</legend>
                    {enrollments.map((e, i) => (
                      <label key={e.id} className="flex items-center gap-3 rounded-md border border-line px-3 py-2">
                        <input type="radio" name="enrollmentId" value={e.id} defaultChecked={i === 0} required={template?.requiresEnrollment} />
                        <span className="flex-1">{e.programTitle} · <bdi className="font-mono text-[13px]">{e.cohortCode}</bdi></span>
                        <StatusBadge status={e.paymentStatus === "Confirmed" ? "Issued" : e.paymentStatus === "Rejected" ? "Revoked" : "PendingApproval"} label={t(`payment.${e.paymentStatus}`)} />
                      </label>
                    ))}
                  </fieldset>
                )
              ) : null}

              {template?.fields.map((f) => <Field key={`${typeCode}.${f.key}`} name={`field.${f.key}`} label={f.label} hint={t("fieldHint")} required maxLength={500} />)}
            </div>

            <div ref={(el) => { steps.current[1] = el; }} hidden={step !== 1} className="flex flex-col gap-4">
              {checks.length ? (
                <ul className="flex flex-col divide-y divide-line">
                  {checks.map((c) => (
                    <li key={c.label} className="flex items-center gap-3 py-2">
                      {c.ok ? <CircleCheck size={18} className="text-valid" aria-hidden /> : <TriangleAlert size={18} className={c.blocks ? "text-revoked" : "text-suspended"} aria-hidden />}
                      <span className="flex-1">{c.label}</span>
                      <span className="font-mono text-[13px] text-ink-muted">{c.value}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-ink-muted">{t("check.noProgram")}</p>}
              {eligible ? <Alert tone="success">{t("check.ok")}</Alert> : <Alert>{t("check.blocked")}</Alert>}
              <label className="flex items-start gap-2 text-sm text-ink">
                <input type="checkbox" name="eligible" required className="mt-1" />
                {t(template?.requiresEnrollment ? "eligibility" : "eligibilityHolder")}
              </label>
            </div>

            <div hidden={step !== 2} className="flex flex-col gap-3 text-sm text-ink">
              <p>{t("sendNote")}</p>
            </div>

            {error ? <Alert>{error}</Alert> : null}
            <div className="flex flex-wrap justify-end gap-3">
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

        <aside aria-label={t("preview")} className="flex flex-col gap-3">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold text-ink">{t("preview")}</span>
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
          <p className="text-[13px] text-ink-muted">{t("previewNote")}</p>
        </aside>
      </div>
    </div>
  );
}
