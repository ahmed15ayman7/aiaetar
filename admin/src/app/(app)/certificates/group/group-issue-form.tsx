"use client";

import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useState } from "react";

import { FormFooter, useForm, type Values } from "@/components/form";
import { Alert, Button, Card, Field, FieldError } from "@/components/ui";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";
import type { IssueTemplate } from "../new/issue-form";

type Person = { id: string; fullName: string; idNumberMasked: string };
type Item = { personId: string; certificateId?: string | null; message?: string | null };
type Result = { programId?: string | null; programCreated: boolean; issued: number; failed: number; items: Item[] };

const MAX = 100;

// Several people, one certificate each: search the registry, tick people (or every result), pick or type the course,
// then save the drafts or send them for approval. The API issues each person on their own, so one refusal leaves
// the others issued, and the result lists who got what.
export function GroupIssueForm({ templates, courses }: { templates: IssueTemplate[]; courses: string[] }) {
  const t = useTranslations("groupIssue");
  const issue = useTranslations("issue");
  const [typeCode, setTypeCode] = useState(templates[0]?.typeCode ?? "");
  const [found, setFound] = useState<Person[] | null>(null);
  const [selected, setSelected] = useState<Person[]>([]);
  const [peopleError, setPeopleError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const template = templates.find((x) => x.typeCode === typeCode);
  const chosen = new Set(selected.map((p) => p.id));

  const check = (values: Values): Record<string, rules.RuleError> => {
    const out: Record<string, rules.RuleError> = {};
    for (const f of template?.fields ?? []) out[`field.${f.key}`] = rules.first(rules.required(values[`field.${f.key}`]), rules.maxLength(values[`field.${f.key}`], 500));
    if (template?.requiresEnrollment) out.courseTitle = rules.first(rules.required(values.courseTitle), rules.maxLength(values.courseTitle, 200));
    out.eligible = values.eligible ? null : { key: "required" };
    return out;
  };

  const form = useForm<Result>({
    fields: ["courseTitle", "eligibilityConfirmed", "personIds"],
    toField: { eligibilityConfirmed: "eligible" },
    check,
    success: (data) => t("done", { issued: data?.issued ?? 0, failed: data?.failed ?? 0 }),
    // The people are picked, not typed: a draft would keep the course without them.
    draft: false,
  });

  async function search(query: string) {
    if (!query.trim()) return;
    const found = await api.get<{ items: Person[] }>(`people?search=${encodeURIComponent(query.trim())}&pageSize=50`);
    setFound(found.data?.items ?? []);
  }

  const toggle = (p: Person) => setSelected(chosen.has(p.id) ? selected.filter((x) => x.id !== p.id) : [...selected, p].slice(0, MAX));
  const allFound = Boolean(found?.length) && found!.every((p) => chosen.has(p.id));
  const toggleAll = () => setSelected(allFound
    ? selected.filter((p) => !found!.some((f) => f.id === p.id))
    : [...selected, ...found!.filter((p) => !chosen.has(p.id))].slice(0, MAX));
  const name = (id: string) => selected.find((p) => p.id === id)?.fullName ?? id;

  if (result) {
    return (
      <Card title={t("done", { issued: result.issued, failed: result.failed })}>
        {result.programCreated ? <Alert tone="warning">{t("programCreated")} <Link className="underline" href={`/programs/${result.programId}`}>{t("openProgram")}</Link></Alert> : null}
        <ul className="flex flex-col divide-y divide-line">
          {result.items.map((i) => (
            <li key={i.personId} className="flex flex-wrap items-center justify-between gap-3 py-2">
              <span>{name(i.personId)}</span>
              {i.certificateId
                ? <Link className="font-semibold text-accent-ink underline" href={`/certificates/${i.certificateId}`}>{t("openCertificate")}</Link>
                : <span className="text-[13px] text-revoked">{i.message}</span>}
            </li>
          ))}
        </ul>
        <div className="mt-4"><Button variant="outline" onClick={() => { setResult(null); setSelected([]); setFound(null); }}>{t("again")}</Button></div>
      </Card>
    );
  }

  return (
    <form
      noValidate
      className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]"
      onClickCapture={(e) => {
        const button = (e.target as HTMLElement).closest("button[type=submit]");
        // Which button sent the form, written where the submit reads it (a state update would land too late).
        const intent = e.currentTarget.elements.namedItem("intent");
        if (button && intent instanceof HTMLInputElement) intent.value = button.hasAttribute("data-draft") ? "draft" : "send";
      }}
      onSubmit={form.handle(async (values) => {
        if (!selected.length) {
          setPeopleError(t("choosePeople"));
          document.getElementById("group-search")?.focus();
          return null;
        }
        setPeopleError(null);
        return api.post<Result>("certificates/group", {
          templateCode: typeCode,
          personIds: selected.map((p) => p.id),
          courseTitle: template?.requiresEnrollment ? values.courseTitle?.trim() : null,
          fields: Object.fromEntries((template?.fields ?? []).map((f) => [f.key, values[`field.${f.key}`] ?? ""])),
          eligibilityConfirmed: values.eligible === "on",
          submit: values.intent !== "draft",
        });
      }, (data) => { if (data) setResult(data); })}
    >
      <input type="hidden" name="intent" defaultValue="send" />
      <Card title={t("people")}>
        <div className="flex flex-col gap-3">
          <div className="flex gap-2">
            <input id="group-search" type="search" className="ai-input" style={{ flex: 1 }} placeholder={issue("search")} aria-label={issue("search")}
              aria-invalid={peopleError ? true : undefined} aria-describedby={peopleError ? "group-search-error" : undefined}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void search(e.currentTarget.value); } }} />
            <Button type="button" variant="navy" onClick={() => void search((document.getElementById("group-search") as HTMLInputElement).value)}>{issue("find")}</Button>
          </div>
          {peopleError ? <span id="group-search-error" className="text-[13px] text-revoked">{peopleError}</span> : null}
          {found?.length === 0 ? <p className="text-sm text-ink-muted">{issue("noPeople")}</p> : null}
          {found?.length ? (
            <div className="rounded-md border border-line">
              <label className="flex items-center gap-3 border-b border-line bg-surface-sunken px-3 py-2 font-semibold">
                <input type="checkbox" checked={allFound} onChange={toggleAll} />
                {t("selectAll", { count: found.length })}
              </label>
              <ul className="flex max-h-80 flex-col divide-y divide-line overflow-y-auto">
                {found.map((p) => (
                  <li key={p.id}>
                    <label className="flex items-center gap-3 px-3 py-2">
                      <input type="checkbox" checked={chosen.has(p.id)} onChange={() => toggle(p)} />
                      <span className="flex-1">{p.fullName}</span>
                      <bdi className="font-mono text-[13px] text-ink-muted">{p.idNumberMasked}</bdi>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <p className="text-sm font-semibold text-ink" role="status">{t("selected", { count: selected.length, max: MAX })}</p>
          {selected.length ? (
            <ul className="flex flex-wrap gap-2">
              {selected.map((p) => (
                <li key={p.id} className="ai-chip">
                  {p.fullName}
                  <button type="button" aria-label={t("remove", { name: p.fullName })} onClick={() => toggle(p)}><X size={14} aria-hidden /></button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </Card>

      <Card title={t("certificate")}>
        <div className="flex flex-col gap-4">
          <label className="ai-field">
            <span className="ai-field-label">{issue("template")}</span>
            <select value={typeCode} onChange={(e) => setTypeCode(e.target.value)} className="ai-select">
              {templates.map((x) => <option key={x.typeCode} value={x.typeCode}>{`${x.code} · ${x.name}`}</option>)}
            </select>
          </label>
          {template?.requiresEnrollment ? (
            <>
              <Field label={t("course")} hint={t("courseHint")} required maxLength={200} list="group-courses" autoComplete="off" {...form.field("courseTitle")} />
              <datalist id="group-courses">{courses.map((c) => <option key={c} value={c} />)}</datalist>
            </>
          ) : null}
          {template?.fields.map((f) => (
            <Field key={`${typeCode}.${f.key}`} label={f.label} required maxLength={500} {...form.field(`field.${f.key}`)} />
          ))}
          <div className="flex flex-col gap-1.5">
            <label className="flex items-start gap-2 text-sm text-ink">
              <input type="checkbox" id="f-eligible" name="eligible" className="mt-1" onBlur={form.field("eligible").onBlur}
                aria-invalid={form.errors.eligible ? true : undefined} aria-describedby={form.errors.eligible ? "f-eligible-error" : undefined} />
              {t("eligibility")}
            </label>
            <FieldError name="eligible" error={form.errors.eligible} />
          </div>
          <FormFooter form={form} className="flex flex-wrap justify-end gap-3" submit={t("send", { count: selected.length })}>
            <Button type="submit" variant="outline" disabled={form.busy} data-draft>{t("saveDrafts")}</Button>
          </FormFooter>
        </div>
      </Card>
    </form>
  );
}
