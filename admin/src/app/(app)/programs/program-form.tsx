"use client";

import { Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Alert, Button, Field, Select, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import { CATEGORIES, STATUSES } from "./options";

export type Module = { title: string; titleAr?: string | null; hours: number; objectives?: string | null; objectivesAr?: string | null };
export type Program = {
  id?: string; code?: string; title?: string; titleAr?: string | null; description?: string | null; descriptionAr?: string | null;
  category?: string; status?: string; hours?: number | null; validityMonths?: number | null; fee?: number; modules?: Module[];
};


// Add or edit a programme (prototype ProgramForm): details, price and validity, then its modules in order.
// The modules are saved with their own request after the programme, because the backend replaces them as a set.
export function ProgramForm({ program }: { program?: Program }) {
  const t = useTranslations("programs");
  const common = useTranslations("common");
  const router = useRouter();
  const editing = Boolean(program?.id);
  const [modules, setModules] = useState<Module[]>(program?.modules ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const edit = (i: number, change: Partial<Module>) => setModules(modules.map((m, j) => (j === i ? { ...m, ...change } : m)));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const body = {
      code: text("code"),
      title: text("title"),
      titleAr: text("titleAr") || null,
      description: text("description") || null,
      descriptionAr: text("descriptionAr") || null,
      category: text("category"),
      status: text("status"),
      hours: Number(text("hours")) || 0,
      validityMonths: text("validityMonths") ? Number(text("validityMonths")) : null,
      fee: Number(text("fee")) || 0,
    };
    setBusy(true);
    setError(null);
    const saved = editing ? await api.put<{ id: string }>(`programs/${program?.id}`, body) : await api.post<{ id: string }>("programs", body);
    const id = saved.data?.id ?? program?.id;
    const done = saved.success && id ? await api.put(`programs/${id}/modules`, { modules }) : saved;
    setBusy(false);
    if (!done.success) return setError(Object.values(done.errors ?? {}).flat()[0] ?? done.message ?? common("error"));
    router.push(`/programs/${id}`);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <section className="ai-card form-sec">
        <div className="form-sec-h"><span className="step-n ai-mono">1</span><h2>{t("basics")}</h2></div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field name="titleAr" label={t("titleAr")} defaultValue={program?.titleAr ?? ""} dir="rtl" maxLength={200} />
          <Field name="title" label={t("titleEn")} defaultValue={program?.title} required dir="ltr" maxLength={200} />
          <Field name="code" label={t("code")} defaultValue={program?.code} required dir="ltr" maxLength={30} hint={t("codeHint")} />
          <Select name="category" label={t("category")} defaultValue={program?.category ?? "Course"}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{t(`categories.${c}`)}</option>)}
          </Select>
          <Field name="hours" label={t("hours")} type="number" min={0} defaultValue={program?.hours ?? 0} dir="ltr" />
          <Field name="fee" label={t("fee")} type="number" min={0} step="0.01" defaultValue={program?.fee ?? 0} dir="ltr" />
          <Field name="validityMonths" label={t("validity")} type="number" min={1} defaultValue={program?.validityMonths ?? ""} dir="ltr" hint={t("validityHint")} />
          <Select name="status" label={t("status")} defaultValue={program?.status ?? "Draft"}>
            {STATUSES.map((s) => <option key={s} value={s}>{t(`statuses.${s}`)}</option>)}
          </Select>
          <Textarea name="descriptionAr" label={t("descriptionAr")} defaultValue={program?.descriptionAr ?? ""} dir="rtl" rows={3} maxLength={4000} />
          <Textarea name="description" label={t("descriptionEn")} defaultValue={program?.description ?? ""} dir="ltr" rows={3} maxLength={4000} />
        </div>
      </section>
      <section className="ai-card form-sec">
        <div className="form-sec-h"><span className="step-n ai-mono">2</span><h2>{t("modules")}</h2></div>
        {modules.map((m, i) => (
          <fieldset key={i} className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_120px_auto]" style={{ border: 0, padding: 0, margin: 0, alignItems: "end" }}>
            <legend className="sr-only">{t("module", { n: i + 1 })}</legend>
            <Field label={t("moduleTitleAr")} value={m.titleAr ?? ""} onChange={(e) => edit(i, { titleAr: e.target.value })} dir="rtl" maxLength={200} />
            <Field label={t("moduleTitle")} value={m.title} onChange={(e) => edit(i, { title: e.target.value })} required dir="ltr" maxLength={200} />
            <Field label={t("hours")} type="number" min={0} value={m.hours} onChange={(e) => edit(i, { hours: Number(e.target.value) || 0 })} dir="ltr" />
            <Button type="button" variant="ghost" aria-label={t("removeModule", { n: i + 1 })} onClick={() => setModules(modules.filter((_, j) => j !== i))}><Trash2 size={16} aria-hidden /></Button>
          </fieldset>
        ))}
        <div><Button type="button" variant="outline" size="sm" onClick={() => setModules([...modules, { title: "", hours: 0 }])}><Plus size={16} aria-hidden />{t("addModule")}</Button></div>
      </section>
      {error ? <Alert>{error}</Alert> : null}
      <div className="flex flex-wrap justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.back()}>{common("cancel")}</Button>
        <Button type="submit" disabled={busy}>{busy ? common("loading") : editing ? t("save") : t("create")}</Button>
      </div>
    </form>
  );
}
