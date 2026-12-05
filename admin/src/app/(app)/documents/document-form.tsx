"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Alert, Button, Field, Select, Textarea } from "@/components/ui";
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

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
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

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <Select name="kind" label={t("kindLabel")} value={kind} onChange={(e) => { setKind(e.target.value as DocumentKind); setError(null); setFileId(null); setFileName(null); }}>
        {documentKinds.map((k) => <option key={k} value={k}>{t(`kindNames.${k}`)}</option>)}
      </Select>

      {kind === "ResultsTranscript" ? (
        <>
          <Select name="enrollmentId" label={t("enrollment")} hint={t("enrollmentHint")} required defaultValue="">
            <option value="" disabled>{t("chooseEnrollment")}</option>
            {enrollments.map((x) => (
              <option key={x.id} value={x.id}>{`${x.personName} · ${x.programTitle} · ${x.cohortCode}`}</option>
            ))}
          </Select>
          <p className="rounded-lg bg-surface-sunken px-4 py-3 text-sm text-ink-muted">{t("transcriptNote")}</p>
        </>
      ) : null}

      {kind === "ProfessionalAssessment" ? (
        <>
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
          <Textarea name="summary" label={t("summary")} maxLength={4000} />
          <Textarea name="summaryAr" label={t("summaryAr")} dir="rtl" maxLength={4000} />
        </>
      ) : null}

      {isUploaded(kind) ? (
        <>
          <Select name="facilityId" label={t("facility")} required defaultValue="">
            <option value="" disabled>{t("chooseFacility")}</option>
            {facilities.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </Select>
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
        </>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="title" label={t("title")} hint={t("titleHint")} maxLength={200} />
        <Field name="titleAr" label={t("titleAr")} dir="rtl" maxLength={200} />
      </div>

      {error ? <Alert>{error}</Alert> : null}
      <div className="flex flex-wrap justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.push("/documents")}>{common("cancel")}</Button>
        <Button type="submit" disabled={busy}>{busy ? common("loading") : t("create")}</Button>
      </div>
    </form>
  );
}
