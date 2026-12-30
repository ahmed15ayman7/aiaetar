"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useState, type FormEvent } from "react";

import { Alert, Button, Field, Select, Textarea } from "@/components/ui";
import { Check } from "lucide-react";
import { FileInput } from "@/components/file-input";
import { FormFooter, useForm, type Values } from "@/components/form";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";
import { carriesQr, documentKinds, isIafLink, isUploaded, sourceFields, type DocumentKind, type SourceField } from "./document-kinds";
import { uploadSource } from "./upload-source";

type Enrollment = { id: string; personName: string; cohortCode: string; programTitle: string };
type Facility = { id: string; name: string };
type Person = { id: string; fullName: string; email?: string | null };

const externalFields = ["externalIssuer", "externalNumber", "externalIssuedOn", "externalValidUntil", "externalUrl"] as const;

// Draft a document. The kind decides the form: a transcript is generated from a completed enrollment, the
// professional assessment is written here, and the reports arrive as the PDF prepared outside the system. A manual
// may wait for its PDF: the draft gives the QR that is printed inside it.
export function DocumentForm({ enrollments, facilities }: { enrollments: Enrollment[]; facilities: Facility[] }) {
  const t = useTranslations("document");
  const common = useTranslations("common");
  const router = useRouter();
  const [kind, setKind] = useState<DocumentKind>("ResultsTranscript");
  const [files, setFiles] = useState<Partial<Record<SourceField, { id: string; name: string }>>>({});
  const [person, setPerson] = useState<Person | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const [searching, setSearching] = useState(false);
  const [step, setStep] = useState(0);
  const [v, setV] = useState({ enrollmentId: "", facilityId: "", summary: "", summaryAr: "", title: "", titleAr: "", verifyCode: "", externalIssuer: "", externalNumber: "", externalIssuedOn: "", externalValidUntil: "", externalUrl: "" });
  const set = (name: keyof typeof v) => (e: { target: { value: string } }) => setV((x) => ({ ...x, [name]: e.target.value }));
  // A step gate ("choose an enrollment first") is not a field error: it belongs to the step, not to a value.
  const [gate, setGate] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const toast = useToast();

  // CreateDocumentDraftDtoValidator: a title of up to 200 in each language and a summary of up to 4000.
  const check = (values: Values): Record<string, rules.RuleError> => ({
    title: rules.maxLength(values.title, 200),
    titleAr: rules.maxLength(values.titleAr, 200),
    summary: rules.maxLength(values.summary, 4000),
    summaryAr: rules.maxLength(values.summaryAr, 4000),
    verifyCode: rules.maxLength(values.verifyCode, 10),
  });
  const form = useForm<{ id: string }>({ fields: ["title", "titleAr", "summary", "summaryAr", "verifyCode", ...externalFields], check, success: t("created") });
  const busy = form.busy || uploading;
  const external = kind === "ExternalCertificate";
  const lacksFile = isUploaded(kind) && !carriesQr(kind) && !sourceFields.some((x) => files[x]);

  async function search(text: string) {
    setSearching(true);
    const result = await api.get<{ items: Person[] }>(`people?search=${encodeURIComponent(text)}&pageSize=8`);
    setSearching(false);
    setPeople(result.data?.items ?? []);
  }

  async function upload(field: SourceField, file: File) {
    setUploading(true);
    setGate(null);
    const stored = await uploadSource(file);
    setUploading(false);
    if (!("id" in stored)) {
      toast("problem" in stored ? t(stored.problem) : stored.message ?? common("error"), "error");
      return;
    }
    setFiles((x) => ({ ...x, [field]: { id: stored.id, name: file.name } }));
    toast(t("fileUploaded", { name: file.name }));
  }

  // What the step you are leaving still needs.
  function missing(from: number): string | null {
    if (from === 1) {
      if (kind === "ResultsTranscript" && !v.enrollmentId) return t("chooseEnrollment");
      if (kind === "ProfessionalAssessment" && !person) return t("choosePerson");
      if (isUploaded(kind) && !v.facilityId) return t("chooseFacility");
    }
    if (from === 2 && lacksFile) return t("chooseFile");
    if (from === 2 && external) {
      if (externalFields.some((x) => x !== "externalUrl" && !v[x].trim())) return t("externalMissing");
      if (v.externalValidUntil < v.externalIssuedOn) return t("externalDates");
      if (!isIafLink(v.externalUrl.trim())) return t("externalUrlInvalid");
    }
    return null;
  }
  function go(to: number) {
    const blocked = to > step ? missing(step) : null;
    if (blocked) {
      setGate(blocked);
      toast(blocked, "error");
      return;
    }
    setGate(null);
    setStep(to);
  }

  // The steps before the last one only move forward; the last one posts the draft through the shared submit, so the
  // rules, the field errors, the toast and the focus all behave the way they do on every other form.
  function advance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    go(step + 1);
  }

  const finalSubmit = form.handle(async () => {
    const text = (name: keyof typeof v) => v[name].trim();
    const body: Record<string, unknown> = { kind, title: text("title") || null, titleAr: text("titleAr") || null };
    if (kind === "ResultsTranscript") body.enrollmentId = text("enrollmentId");
    if (kind === "ProfessionalAssessment") {
      if (!person) {
        setGate(t("choosePerson"));
        return { success: false, statusCode: 0, message: t("choosePerson") };
      }
      body.personId = person.id;
      body.summary = text("summary") || null;
      body.summaryAr = text("summaryAr") || null;
    }
    if (isUploaded(kind)) {
      if (!text("facilityId") || lacksFile) {
        const message = text("facilityId") ? t("chooseFile") : t("chooseFacility");
        setGate(message);
        return { success: false, statusCode: 0, message };
      }
      body.facilityId = text("facilityId");
      for (const field of sourceFields) body[field] = files[field]?.id ?? null;
      if (carriesQr(kind)) body.verifyCode = text("verifyCode") || null;
      if (external) {
        for (const field of externalFields) body[field] = text(field) || null;
        body.summary = text("summary") || null;
        body.summaryAr = text("summaryAr") || null;
      }
    }
    const result = await api.post<{ id: string }>("documents", body);
    if (result.success) {
      router.push(`/documents/${result.data?.id}`);
      router.refresh();
    }
    return result;
  });

  // Anything entered counts as unsaved until the draft is created.
  const dirty = !busy && (step > 0 || Object.keys(files).length > 0 || person !== null || Object.values(v).some(Boolean));
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const steps = ["stepType", "stepHolder", "stepData", "stepReview"] as const;
  const holderLabel = person?.fullName ?? enrollments.find((x) => x.id === v.enrollmentId)?.personName ?? facilities.find((x) => x.id === v.facilityId)?.name ?? "—";

  return (
    <form noValidate onSubmit={step < 3 ? advance : finalSubmit} className="flex flex-col gap-6">
      <ol className="flex items-center gap-2" aria-label={t("stepsLabel")}>
        {steps.map((name, i) => (
          <li key={name} aria-current={i === step ? "step" : undefined} className="relative flex min-w-0 flex-1 items-center gap-2">
            <span className={`flex size-8 shrink-0 items-center justify-center rounded-full border text-sm font-bold ${i < step ? "border-accent bg-accent text-on-accent" : i === step ? "border-accent text-accent-ink" : "border-line text-ink-muted"}`}>
              {i < step ? <Check size={16} aria-hidden /> : i + 1}
            </span>
            {/* On a phone only the current step is named; the others keep their number. */}
            <span className={`text-sm ${i === step ? "font-semibold text-heading" : "text-ink-muted max-sm:sr-only"}`}>{t(name)}</span>
            {i < steps.length - 1 ? <span className={`h-px flex-1 ${i < step ? "bg-accent" : "bg-line"}`} aria-hidden /> : null}
          </li>
        ))}
      </ol>

      {step === 0 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {documentKinds.map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={kind === k}
              onClick={() => { setKind(k); setGate(null); form.reset(); setFiles({}); }}
              className={`rounded-lg border px-4 py-3 text-start ${kind === k ? "border-accent bg-surface-sunken text-heading" : "border-line text-ink hover:bg-surface-sunken"}`}
            >
              <span className="block font-semibold">{t(`kindNames.${k}`)}</span>
              <span className="block text-[13px] text-ink-muted">{t(k === "ExternalCertificate" ? "howExternal" : k === "InstitutionalManual" ? "howInstitutional" : k === "Manual" ? "howManual" : isUploaded(k) ? "howUploaded" : k === "ResultsTranscript" ? "howGenerated" : "howWritten")}</span>
            </button>
          ))}
        </div>
      ) : null}

      {step === 1 ? (
        <>
          {kind === "ResultsTranscript" ? (
            <>
              <Select name="enrollmentId" label={t("enrollment")} hint={t("enrollmentHint")} value={v.enrollmentId} onChange={set("enrollmentId")}>
                <option value="" disabled>{t("chooseEnrollment")}</option>
                {enrollments.map((x) => (
                  <option key={x.id} value={x.id}>{`${x.personName} · ${x.programTitle} · ${x.cohortCode}`}</option>
                ))}
              </Select>
              <p className="rounded-lg bg-surface-sunken px-4 py-3 text-sm text-ink-muted">{t("transcriptNote")}</p>
            </>
          ) : null}

          {kind === "ProfessionalAssessment" ? (
            <div className="flex flex-col gap-2">
              <span className="text-sm font-semibold text-ink">{t("person")}</span>
              <div className="flex flex-wrap gap-2">
                <input
                  type="search"
                  placeholder={t("personSearch")}
                  aria-label={t("personSearch")}
                  onChange={(e) => { if (e.target.value.trim().length >= 2) void search(e.target.value.trim()); }}
                  className="h-11 min-w-64 flex-1 rounded-md border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted"
                />
                {searching ? <span className="self-center text-sm text-ink-muted">{common("loading")}</span> : null}
              </div>
              {people.length ? (
                <ul className="flex flex-col divide-y divide-line rounded-md border border-line">
                  {people.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => setPerson(p)}
                        aria-pressed={person?.id === p.id}
                        className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-start text-sm ${person?.id === p.id ? "bg-gold-pale text-navy" : "hover:bg-surface-sunken"}`}
                      >
                        <span className="font-semibold">{p.fullName}</span>
                        <bdi className="text-ink-muted">{p.email ?? ""}</bdi>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
              {person ? <p className="text-sm text-ink">{t("chosenPerson", { name: person.fullName })}</p> : null}
            </div>
          ) : null}

          {isUploaded(kind) ? (
            <Select name="facilityId" label={t("facility")} value={v.facilityId} onChange={set("facilityId")}>
              <option value="" disabled>{t("chooseFacility")}</option>
              {facilities.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </Select>
          ) : null}
        </>
      ) : null}

      {step === 2 ? (
        <>
          {kind === "ProfessionalAssessment" ? (
            <>
              <Textarea label={t("summary")} hint={t("summaryHint")} maxLength={4000} value={v.summary} onChange={set("summary")} {...form.field("summary")} />
              <Textarea label={t("summaryAr")} hint={t("summaryHint")} dir="rtl" maxLength={4000} value={v.summaryAr} onChange={set("summaryAr")} {...form.field("summaryAr")} />
            </>
          ) : null}
          {isUploaded(kind) ? (
            <div className="flex flex-col gap-2">
              <div className="grid gap-5 sm:grid-cols-2">
                {sourceFields.map((field) => (
                  <div key={field} className="flex flex-col gap-2">
                    <span className="text-sm font-semibold text-ink">{t(field)}</span>
                    <FileInput
                      accept="application/pdf"
                      aria-label={t(field)}
                      disabled={uploading}
                      onChange={(e) => { const file = e.target.files?.[0]; if (file) void upload(field, file); }}
                      className="text-sm text-ink"
                    />
                    {files[field] ? <span className="text-sm text-valid">{t("uploaded", { name: files[field].name })}</span> : null}
                  </div>
                ))}
              </div>
              <p className="text-[13px] text-ink-muted">{t(external ? "externalFileHint" : carriesQr(kind) ? "manualFileHint" : "sourceFileHint")}</p>
            </div>
          ) : null}
          {kind === "ResultsTranscript" ? <p className="rounded-lg bg-surface-sunken px-4 py-3 text-sm text-ink-muted">{t("transcriptNote")}</p> : null}
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={t("title")} hint={t(external ? "externalTitleHint" : "titleHint")} maxLength={200} value={v.title} onChange={set("title")} {...form.field("title")} />
            <Field label={t("titleAr")} hint={t("titleArHint")} dir="rtl" maxLength={200} value={v.titleAr} onChange={set("titleAr")} {...form.field("titleAr")} />
            {carriesQr(kind) && !external ? <Field label={t("printedCode")} hint={t("printedCodeHint")} dir="ltr" maxLength={10} value={v.verifyCode} onChange={set("verifyCode")} {...form.field("verifyCode")} /> : null}
            {external ? (
              <>
                <Field label={t("externalIssuer")} hint={t("externalIssuerHint")} required maxLength={200} value={v.externalIssuer} onChange={set("externalIssuer")} {...form.field("externalIssuer")} />
                <Field label={t("externalNumber")} hint={t("externalNumberHint")} required dir="ltr" maxLength={64} value={v.externalNumber} onChange={set("externalNumber")} {...form.field("externalNumber")} />
                <Field label={t("externalIssuedOn")} type="date" required value={v.externalIssuedOn} onChange={set("externalIssuedOn")} {...form.field("externalIssuedOn")} />
                <Field label={t("externalValidUntil")} type="date" required hint={t("externalValidUntilHint")} value={v.externalValidUntil} onChange={set("externalValidUntil")} {...form.field("externalValidUntil")} />
                <Field label={t("externalUrl")} type="url" dir="ltr" hint={t("externalUrlHint")} maxLength={512} value={v.externalUrl} onChange={set("externalUrl")} {...form.field("externalUrl")} />
                <Field label={t("scope")} maxLength={4000} value={v.summary} onChange={set("summary")} {...form.field("summary")} />
                <Field label={t("scopeAr")} dir="rtl" maxLength={4000} value={v.summaryAr} onChange={set("summaryAr")} {...form.field("summaryAr")} />
              </>
            ) : null}
          </div>
        </>
      ) : null}

      {step === 3 ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 self-start text-sm">
            <dt className="text-ink-muted">{t("kindLabel")}</dt>
            <dd>{t(`kindNames.${kind}`)}</dd>
            <dt className="text-ink-muted">{t("holder")}</dt>
            <dd>{holderLabel}</dd>
            <dt className="text-ink-muted">{t("title")}</dt>
            <dd>{v.title || t(`kindNames.${kind}`)}</dd>
            {external ? externalFields.map((field) => v[field] ? (
              <Fragment key={field}><dt className="text-ink-muted">{t(field)}</dt><dd className="break-all"><bdi>{v[field]}</bdi></dd></Fragment>
            ) : null) : null}
            {sourceFields.map((field) => files[field] ? (
              <Fragment key={field}><dt className="text-ink-muted">{t(field)}</dt><dd><bdi>{files[field].name}</bdi></dd></Fragment>
            ) : null)}
          </dl>
          <div className="relative flex min-h-48 flex-col items-center justify-center gap-2 overflow-hidden rounded-md border border-line bg-surface-sunken p-6 text-center">
            <span className="text-sm font-bold tracking-widest text-accent-ink">AIAETAR</span>
            <span className="text-xl font-bold text-heading">{holderLabel}</span>
            <span className="text-sm text-ink">{v.title || t(`kindNames.${kind}`)}</span>
            <span className="pointer-events-none absolute inset-x-0 bottom-6 flex justify-center">
              <span className="-rotate-12 rounded-md border-4 border-accent px-5 py-1 text-3xl font-black tracking-widest text-accent opacity-30">{t("stampDraft")}</span>
            </span>
          </div>
          <p className="text-[13px] text-ink-muted lg:col-span-2">{t("reviewNote")}</p>
        </div>
      ) : null}

      {gate ? <Alert>{gate}</Alert> : null}
      <FormFooter
        form={form}
        submit={step < 3 ? common("submit") : t("create")}
        className="flex flex-wrap justify-between gap-3 border-t border-line pt-4"
      >
        <Button type="button" variant="outline" onClick={() => (step === 0 ? (!dirty || window.confirm(t("leaveWarning"))) && router.push("/documents") : go(step - 1))}>{step === 0 ? common("cancel") : common("back")}</Button>
      </FormFooter>
    </form>
  );
}
