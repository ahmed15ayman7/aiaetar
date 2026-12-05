"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Alert, Button, Card, Field, StatusBadge } from "@/components/ui";
import { api } from "@/lib/api";

export type IssueTemplate = { code: string; typeCode: string; name: string; requiresEnrollment: boolean; fields: { key: string; label: string }[] };
type Person = { id: string; fullName: string; idNumberMasked: string };
type Enrollment = { id: string; cohortCode: string; programTitle: string; paymentStatus: string };

const selectClass = "h-11 rounded-md border border-line-strong bg-surface px-3 text-[15px] text-ink";

export function IssueForm({ templates }: { templates: IssueTemplate[] }) {
  const t = useTranslations("issue");
  const common = useTranslations("common");
  const router = useRouter();
  const [typeCode, setTypeCode] = useState(templates[0]?.typeCode ?? "");
  const [people, setPeople] = useState<Person[] | null>(null);
  const [person, setPerson] = useState<Person | null>(null);
  const [enrollments, setEnrollments] = useState<Enrollment[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const template = templates.find((x) => x.typeCode === typeCode);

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
    if (!created.data) {
      setBusy(false);
      return setError(Object.values(created.errors ?? {}).flat()[0] ?? created.message ?? common("error"));
    }
    // If sending is refused the draft stays saved; its page shows the state and offers to send again.
    if (send) await api.post(`certificates/${created.data.id}/submit`);
    router.push(`/certificates/${created.data.id}`);
  }

  return (
    <Card>
      <form onSubmit={save} className="flex max-w-2xl flex-col gap-5">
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

        <label className="flex items-start gap-2 text-sm text-ink">
          <input type="checkbox" name="eligible" className="mt-1" />
          {t("eligibility")}
        </label>

        {error ? <Alert>{error}</Alert> : null}
        <div className="flex flex-wrap justify-end gap-3">
          <Button type="submit" name="action" value="draft" variant="outline" disabled={busy || !person}>{t("saveDraft")}</Button>
          <Button type="submit" name="action" value="send" disabled={busy || !person}>{busy ? common("loading") : t("saveAndSend")}</Button>
        </div>
      </form>
    </Card>
  );
}
