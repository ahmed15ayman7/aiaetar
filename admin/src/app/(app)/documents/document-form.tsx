"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { Alert, Button, Field, Select, Textarea } from "@/components/ui";
import { Check } from "lucide-react";
import { api } from "@/lib/api";
import { documentKinds, isUploaded, type DocumentKind } from "./document-kinds";

type Enrollment = { id: string; personName: string; cohortCode: string; programTitle: string };
type Facility = { id: string; name: string };
type Person = { id: string; fullName: string; email?: string | null };

// Draft a document. The kind decides the form: a transcript is generated from a completed enrollment, the
// professional assessment is written here, and the four reports arrive as the PDF prepared outside the system.
export function DocumentForm({ enrollments, facilities }: { enrollments: Enrollment[]; facilities: Facility[] }) {
  const t = useTranslations("document");
  const common = useTranslations("common");
  const router = useRouter();
  const [kind, setKind] = useState<DocumentKind>("ResultsTranscript");
  const [fileId, setFileId] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [person, setPerson] = useState<Person | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const [searching, setSearching] = useState(false);
  const [step, setStep] = useState(0);
  const [v, setV] = useState({ enrollmentId: "", facilityId: "", summary: "", summaryAr: "", title: "", titleAr: "" });
  const set = (name: keyof typeof v) => (e: { target: { value: string } }) => setV((x) => ({ ...x, [name]: e.target.value }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function search(text: string) {
    setSearching(true);
    const result = await api.get<{ items: Person[] }>(`people?search=${encodeURIComponent(text)}&pageSize=8`);
    setSearching(false);
    setPeople(result.data?.items ?? []);
  }

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    const form = new FormData();
    form.append("file", file);
    const stored = await api.upload<{ id: string }>("documents/files", form);
    setBusy(false);
    if (!stored.success || !stored.data) return setError(stored.message ?? common("error"));
    setFileId(stored.data.id);
    setFileName(file.name);
  }

  // What the step you are leaving still needs.
  function missing(from: number): string | null {
    if (from === 1) {
      if (kind === "ResultsTranscript" && !v.enrollmentId) return t("chooseEnrollment");
      if (kind === "ProfessionalAssessment" && !person) return t("choosePerson");
      if (isUploaded(kind) && !v.facilityId) return t("chooseFacility");
    }
    if (from === 2 && isUploaded(kind) && !fileId) return t("chooseFile");
    return null;
  }
  function go(to: number) {
    const gate = to > step ? missing(step) : null;
    if (gate) return setError(gate);
    setError(null);
    setStep(to);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step < 3) return go(step + 1);
    const text = (name: keyof typeof v) => v[name].trim();
    const body: Record<string, unknown> = { kind, title: text("title") || null, titleAr: text("titleAr") || null };
    if (kind === "ResultsTranscript") body.enrollmentId = text("enrollmentId");
    if (kind === "ProfessionalAssessment") {
      if (!person) return setError(t("choosePerson"));
      body.personId = person.id;
      body.summary = text("summary") || null;
      body.summaryAr = text("summaryAr") || null;
    }
    if (isUploaded(kind)) {
      if (!text("facilityId")) return setError(t("chooseFacility"));
      if (!fileId) return setError(t("chooseFile"));
      body.facilityId = text("facilityId");
      body.sourceFileId = fileId;
    }
    setBusy(true);
    setError(null);
    const result = await api.post<{ id: string }>("documents", body);
    setBusy(false);
    if (!result.success) return setError(Object.values(result.errors ?? {}).flat()[0] ?? result.message ?? common("error"));
    router.push(`/documents/${result.data?.id}`);
    router.refresh();
  }

  // Anything entered counts as unsaved until the draft is created.
  const dirty = !busy && (step > 0 || fileId !== null || person !== null || Object.values(v).some(Boolean));
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const steps = ["stepType", "stepHolder", "stepData", "stepReview"] as const;
  const holderLabel = person?.fullName ?? enrollments.find((x) => x.id === v.enrollmentId)?.personName ?? facilities.find((x) => x.id === v.facilityId)?.name ?? "—";

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      <ol className="flex items-center gap-2" aria-label={t("stepsLabel")}>
        {steps.map((name, i) => (
          <li key={name} aria-current={i === step ? "step" : undefined} className="flex flex-1 items-center gap-2">
            <span className={`flex size-8 shrink-0 items-center justify-center rounded-full border text-sm font-bold ${i < step ? "border-accent bg-accent text-on-accent" : i === step ? "border-accent text-accent-ink" : "border-line text-ink-muted"}`}>
              {i < step ? <Check size={16} aria-hidden /> : i + 1}
            </span>
            <span className={`text-sm ${i === step ? "font-semibold text-heading" : "text-ink-muted"}`}>{t(name)}</span>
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
              onClick={() => { setKind(k); setError(null); setFileId(null); setFileName(null); }}
              className={`rounded-lg border px-4 py-3 text-start ${kind === k ? "border-accent bg-surface-sunken text-heading" : "border-line text-ink hover:bg-surface-sunken"}`}
            >
              <span className="block font-semibold">{t(`kindNames.${k}`)}</span>
              <span className="block text-[13px] text-ink-muted">{t(isUploaded(k) ? "howUploaded" : k === "ResultsTranscript" ? "howGenerated" : "howWritten")}</span>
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
              <Textarea name="summary" label={t("summary")} maxLength={4000} value={v.summary} onChange={set("summary")} />
              <Textarea name="summaryAr" label={t("summaryAr")} dir="rtl" maxLength={4000} value={v.summaryAr} onChange={set("summaryAr")} />
            </>
          ) : null}
          {isUploaded(kind) ? (
            <div className="flex flex-col gap-2">
              <span className="text-sm font-semibold text-ink">{t("sourceFile")}</span>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="file"
                  accept="application/pdf"
                  aria-label={t("sourceFile")}
                  onChange={(e) => { const file = e.target.files?.[0]; if (file) void upload(file); }}
                  className="text-sm text-ink"
                />
                {fileName ? <span className="text-sm text-valid">{t("uploaded", { name: fileName })}</span> : null}
              </div>
              <p className="text-[13px] text-ink-muted">{t("sourceFileHint")}</p>
            </div>
          ) : null}
          {kind === "ResultsTranscript" ? <p className="rounded-lg bg-surface-sunken px-4 py-3 text-sm text-ink-muted">{t("transcriptNote")}</p> : null}
          <div className="grid gap-5 sm:grid-cols-2">
            <Field name="title" label={t("title")} hint={t("titleHint")} maxLength={200} value={v.title} onChange={set("title")} />
            <Field name="titleAr" label={t("titleAr")} dir="rtl" maxLength={200} value={v.titleAr} onChange={set("titleAr")} />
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
            {fileName ? (<><dt className="text-ink-muted">{t("sourceFile")}</dt><dd dir="ltr">{fileName}</dd></>) : null}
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

      {error ? <Alert>{error}</Alert> : null}
      <div className="flex flex-wrap justify-between gap-3 border-t border-line pt-4">
        <Button type="button" variant="outline" onClick={() => (step === 0 ? (!dirty || window.confirm(t("leaveWarning"))) && router.push("/documents") : go(step - 1))}>{step === 0 ? common("cancel") : common("back")}</Button>
        <Button type="submit" disabled={busy}>{busy ? common("loading") : step < 3 ? common("submit") : t("create")}</Button>
      </div>
    </form>
  );
}
