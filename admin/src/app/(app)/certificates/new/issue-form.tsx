"use client";

import { CircleCheck, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { FileInput } from "@/components/file-input";
import { useForm, type Values } from "@/components/form";
import { Alert, Button, Card, Field, FieldError, Select, StatusBadge, buttonClass } from "@/components/ui";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api";
import { firstError, focusFirst } from "@/lib/form-errors";
import * as rules from "@/lib/rules";
import { sourceFields, type SourceField } from "../../documents/document-kinds";
import { uploadSource } from "../../documents/upload-source";

export type IssueTemplate = { code: string; typeCode: string; name: string; holderKind: string; requiresEnrollment: boolean; fields: { key: string; label: string }[] };
export type FacilityOption = { id: string; name: string };
type Person = { id: string; fullName: string; idNumberMasked: string };
type Enrollment = { id: string; cohortCode: string; programTitle: string; paymentStatus: string; status: string };

const selectClass = "ai-select";
const STEPS = ["data", "review", "send"] as const;

// The prototype's issue journey, cut to what the backend does: numbers, QR and the signed PDF come at approval,
// so the steps are enter the data, check the record, then save or send. One form underneath, so nothing is lost
// moving between steps, and one set of rules underneath that, so a step refuses exactly what the API would.
export function IssueForm({ templates, facilities }: { templates: IssueTemplate[]; facilities: FacilityOption[] }) {
  const t = useTranslations("issue");
  const doc = useTranslations("document");
  const common = useTranslations("common");
  const v = useTranslations("validation");
  const toast = useToast();
  const router = useRouter();
  const formEl = useRef<HTMLFormElement>(null);
  const [step, setStep] = useState(0);
  const [typeCode, setTypeCode] = useState(templates[0]?.typeCode ?? "");
  const [people, setPeople] = useState<Person[] | null>(null);
  const [person, setPerson] = useState<Person | null>(null);
  const [personError, setPersonError] = useState<string | null>(null);
  const [enrollments, setEnrollments] = useState<Enrollment[] | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [intent, setIntent] = useState<"draft" | "send">("draft");
  const [savedDraft, setSavedDraft] = useState<string | null>(null);
  const [files, setFiles] = useState<Partial<Record<SourceField, { id: string; name: string }>>>({});
  const [uploading, setUploading] = useState(false);
  const template = templates.find((x) => x.typeCode === typeCode);
  const forFacility = template?.holderKind === "Facility";
  const holderName = forFacility ? facilities.find((x) => x.id === values.facilityId)?.name : person?.fullName;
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

  // The rules this form mirrors: every template field is required and capped at 500, an enrolment is required when
  // the template is issued for a program, and the eligibility confirmation has to be given. The API's refusal of the
  // whole fields dictionary has no single input to land under, so it is reported in the footer rather than swallowed.
  const check = (entered: Values): Record<string, rules.RuleError> => {
    const found: Record<string, rules.RuleError> = {};
    for (const f of template?.fields ?? []) {
      const key = `field.${f.key}`;
      found[key] = rules.first(rules.required(entered[key]), rules.maxLength(entered[key], 500));
    }
    if (forFacility) found.facilityId = rules.required(entered.facilityId);
    if (template?.requiresEnrollment) found.enrollmentId = rules.required(entered.enrollmentId);
    if (entered.verifyCode) found.verifyCode = rules.printedCode(entered.verifyCode);
    found.eligible = entered.eligible ? null : { key: "required" };
    return found;
  };

  const form = useForm<{ id: string }>({
    fields: ["facilityId", "enrollmentId", "verifyCode", "eligibilityConfirmed"],
    toField: { eligibilityConfirmed: "eligible" },
    check,
    success: () => (intent === "send" ? t("sent") : t("draftSaved")),
  });

  const entered = (): Values => {
    const out: Values = {};
    if (!formEl.current) return out;
    for (const [key, value] of new FormData(formEl.current).entries()) out[key] = typeof value === "string" ? value : "";
    return out;
  };

  async function upload(field: SourceField, file: File) {
    setUploading(true);
    const stored = await uploadSource(file, "certificates/files");
    setUploading(false);
    if (!("id" in stored)) {
      toast("problem" in stored ? doc(stored.problem) : stored.message ?? common("error"), "error");
      return;
    }
    setFiles((x) => ({ ...x, [field]: { id: stored.id, name: file.name } }));
    toast(doc("fileUploaded", { name: file.name }));
  }

  async function find(query: string) {
    if (!query.trim()) return;
    const result = await api.get<{ items: Person[] }>(`people?search=${encodeURIComponent(query.trim())}&pageSize=8`);
    setPeople(result.data?.items ?? []);
  }

  async function pick(p: Person) {
    setPerson(p);
    setPersonError(null);
    setPeople(null);
    const result = await api.get<{ items: Enrollment[] }>(`enrollments?personId=${p.id}&pageSize=50`);
    setEnrollments(result.data?.items ?? []);
  }

  // Each step refuses its own inputs before moving on, in the app's words rather than the browser's, and puts the
  // caret on the first one that is wrong.
  function next() {
    const all = check(entered());
    // The eligibility confirmation is asked for on the review step and that is the only step where it is on screen.
    // Requiring it while leaving the data step meant asking the officer to tick a box they could not see, so the
    // wizard never left its first step. It is still required to leave the review step, and to submit.
    if (step === 0) delete all.eligible;
    const mine = Object.fromEntries(Object.entries(all).filter(([, error]) => error));
    const placed: Record<string, string> = {};
    for (const [field, error] of Object.entries(mine)) placed[field] = v(error!.key, error!.values);
    form.setErrors(placed);
    if (Object.keys(placed).length) {
      focusFirst(placed);
      toast(v("checkFields"), "error");
      return;
    }
    if (step === 0 && !forFacility && !person) {
      setPersonError(t("choosePerson"));
      document.getElementById("person-search")?.focus();
      toast(v("checkFields"), "error");
      return;
    }
    setPersonError(null);
    setStep(step + 1);
  }

  return (
    <div className="flex flex-col gap-6">
      <ol className="steps-mini" style={{ listStyle: "none", padding: 0, margin: 0 }}>
        {STEPS.map((s, i) => (
          <li key={s} aria-current={i === step ? "step" : undefined} style={{ display: "contents" }}>
            <span className={i < step ? "done" : i === step ? "on" : ""}>{i < step ? "✓ " : ""}{t(`step.${s}`)}</span>
          </li>
        ))}
      </ol>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Card title={t(`step.${STEPS[step]}`)}>
          <form
            ref={formEl}
            onSubmit={form.handle(async (submitted) => {
              if (!template || (!forFacility && !person)) return null;
              const created = await api.post<{ id: string }>("certificates", {
                templateCode: template.typeCode,
                personId: forFacility ? null : person!.id,
                facilityId: forFacility ? submitted.facilityId : null,
                enrollmentId: forFacility ? null : submitted.enrollmentId || null,
                fields: Object.fromEntries(template.fields.map((f) => [f.key, String(submitted[`field.${f.key}`] ?? "")])),
                eligibilityConfirmed: submitted.eligible === "on",
                verifyCode: submitted.verifyCode?.trim() || null,
                sourceFileId: files.sourceFileId?.id ?? null,
                sourceFileArId: files.sourceFileArId?.id ?? null,
              });
              // A duplicate is a refusal that still carries a body: the API answers 409 AlreadyExists and puts the existing
              // certificate in data, so data alone would read that refusal as a save. The submit below would then go to the
              // certificate that already exists, be refused again as NotEditable, and the officer would hear the second refusal
              // instead of the real one. success decides; a refusal creates nothing and leaves the step alone.
              if (!created.success || !created.data) return created;
              if (intent === "send") {
                const sent = await api.post(`certificates/${created.data.id}/submit`);
                if (!sent.success) {
                  // The draft is saved; saving again would make a second one, so the form stops here and links to it.
                  const message = t("sendFailed", { message: firstError(sent, common("error")) });
                  setSavedDraft(created.data.id);
                  form.setFailure(message);
                  toast(message, "error");
                  return null;
                }
              }
              return created;
            }, (data) => { if (data?.id) router.push(`/certificates/${data.id}`); })}
            onChange={(e) => {
              const el = e.target as unknown as HTMLInputElement;
              if (el.name) setValues((current) => ({ ...current, [el.name]: el.type === "checkbox" ? String(el.checked) : el.value }));
            }}
            className="flex flex-col gap-5"
            noValidate
          >
            <div hidden={step !== 0} className="flex flex-col gap-5">
              <label className="ai-field">
                <span className="ai-field-label">{t("template")}</span>
                <select value={typeCode} onChange={(e) => setTypeCode(e.target.value)} className={selectClass}>
                  {templates.map((x) => <option key={x.typeCode} value={x.typeCode}>{`${x.code} · ${x.name}`}</option>)}
                </select>
                <span className="ai-field-hint">{t("templateHint")}</span>
              </label>

              {forFacility ? (
                <Select label={t("facility")} required defaultValue="" hint={t("facilityHint")} {...form.field("facilityId")}>
                  <option value="" disabled>{t("chooseFacility")}</option>
                  {facilities.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </Select>
              ) : <fieldset className="flex flex-col gap-2">
                <legend className="ai-field-label">{t("person")}</legend>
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
                        aria-invalid={personError ? true : undefined}
                        aria-describedby={personError ? "person-search-error" : "person-search-hint"}
                        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void find(e.currentTarget.value); } }}
                        className="ai-input" style={{ flex: 1 }}
                      />
                      <Button type="button" variant="navy" onClick={() => void find((document.getElementById("person-search") as HTMLInputElement).value)}>{t("find")}</Button>
                    </div>
                    {personError ? (
                      <span id="person-search-error" className="text-[13px] text-revoked">{personError}</span>
                    ) : (
                      <span id="person-search-hint" className="ai-field-hint">{t("searchHint")}</span>
                    )}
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
              </fieldset>}

              {!forFacility && person && enrollments ? (
                enrollments.length === 0 ? (
                  template?.requiresEnrollment ? <Alert tone="warning">{t("noEnrollments")}</Alert> : null
                ) : (
                  <fieldset className="flex flex-col gap-2">
                    <legend className="ai-field-label">{t("enrollment")}</legend>
                    {enrollments.map((e, i) => (
                      <label key={e.id} className="flex items-center gap-3 rounded-md border border-line px-3 py-2">
                        <input type="radio" id={i === 0 ? "f-enrollmentId" : undefined} name="enrollmentId" value={e.id} defaultChecked={i === 0} onBlur={form.field("enrollmentId").onBlur} />
                        <span className="flex-1">{e.programTitle} · <bdi className="font-mono text-[13px]">{e.cohortCode}</bdi></span>
                        <StatusBadge status={e.paymentStatus === "Confirmed" ? "Issued" : e.paymentStatus === "Rejected" ? "Revoked" : "PendingApproval"} label={t(`payment.${e.paymentStatus}`)} />
                      </label>
                    ))}
                    <span className="ai-field-hint">{t("enrollmentHint")}</span>
                    <FieldError name="enrollmentId" error={form.errors.enrollmentId} />
                  </fieldset>
                )
              ) : null}

              {template?.fields.map((f) => (
                <Field key={`${typeCode}.${f.key}`} label={f.label} hint={t("fieldHint")} required maxLength={500} {...form.field(`field.${f.key}`)} />
              ))}

              <fieldset className="flex flex-col gap-4 border-t border-line pt-5">
                <legend className="sr-only">{t("ready")}</legend>
                <div>
                  <span className="ai-field-label">{t("ready")}</span>
                  <p className="text-[13px] text-ink-muted">{t("readyHint")}</p>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  {[...sourceFields].reverse().map((field) => (
                    <div key={field} className="flex flex-col gap-2">
                      <span className="text-sm font-semibold text-ink">{doc(field)}</span>
                      <FileInput
                        accept="application/pdf"
                        aria-label={doc(field)}
                        disabled={uploading}
                        onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void upload(field, file); }}
                        className="text-sm text-ink"
                      />
                      {files[field] ? <span className="text-sm text-valid">{doc("uploaded", { name: files[field].name })}</span> : null}
                    </div>
                  ))}
                </div>
                <Field label={doc("printedCode")} hint={t("printedCodeHint")} dir="ltr" maxLength={10} {...form.field("verifyCode")} />
              </fieldset>
            </div>

            <div hidden={step !== 1} className="flex flex-col gap-4">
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
              <div className="flex flex-col gap-1.5">
                <label className="flex items-start gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    id="f-eligible"
                    name="eligible"
                    className="mt-1"
                    onBlur={form.field("eligible").onBlur}
                    aria-invalid={form.errors.eligible ? true : undefined}
                    aria-describedby={form.errors.eligible ? "f-eligible-error" : undefined}
                  />
                  {t(template?.requiresEnrollment ? "eligibility" : "eligibilityHolder")}
                </label>
                <FieldError name="eligible" error={form.errors.eligible} />
              </div>
            </div>

            <div hidden={step !== 2} className="flex flex-col gap-3 text-sm text-ink">
              <p>{t("sendNote")}</p>
            </div>

            {form.failure ? <Alert>{form.failure}</Alert> : null}
            {Object.keys(form.errors).length ? (
              <p role="status" className="text-[13px] font-semibold text-revoked">{v("checkFields")}</p>
            ) : null}
            {/* As in FormFooter: a press must not blur the field first, or its error moves the button away from the click. */}
            <div className="flex flex-wrap justify-end gap-3" onMouseDown={(e) => e.preventDefault()}>
              {step > 0 && !savedDraft ? <Button type="button" variant="outline" onClick={() => setStep(step - 1)}>{common("back")}</Button> : null}
              {savedDraft ? (
                <Link href={`/certificates/${savedDraft}`} className={buttonClass("primary")}>{t("openDraft")}</Link>
              ) : step < 2 ? (
                <Button type="button" onClick={next} disabled={uploading || (step === 1 && !eligible)}>{t(`next.${STEPS[step + 1]}`)}</Button>
              ) : (
                <>
                  <Button type="submit" variant="outline" disabled={form.busy} onClick={() => setIntent("draft")}>{t("saveDraft")}</Button>
                  <Button type="submit" disabled={form.busy} onClick={() => setIntent("send")}>{form.busy ? common("loading") : t("saveAndSend")}</Button>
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
            <b className="text-xl text-navy">{holderName ?? "—"}</b>
            {enrollment && !forFacility ? <span className="text-sm text-ink">{enrollment.programTitle}</span> : null}
            {template?.fields.map((f) => values[`field.${f.key}`] ? <span key={f.key} className="text-sm text-ink">{values[`field.${f.key}`]}</span> : null)}
            <bdi className="mt-1 font-mono text-[12px] text-ink-muted">{`${template?.code ?? ""}-${new Date().getFullYear()}-·····`}</bdi>
          </div>
          <p className="text-[13px] text-ink-muted">{t("previewNote")}</p>
        </aside>
      </div>
    </div>
  );
}
