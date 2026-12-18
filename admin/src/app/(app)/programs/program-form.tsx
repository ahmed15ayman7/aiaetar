"use client";

import { Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { FormFooter, useForm, type Values } from "@/components/form";
import { Button, Field, Select, Textarea } from "@/components/ui";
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
  const form = useForm<{ id: string }>({
    fields: ["code", "title", "titleAr", "description", "descriptionAr", "category", "status", "hours", "validityMonths", "fee", "modules"],
    success: editing ? common("saved") : t("created"),
    autosave: editing,
  });

  const edit = (i: number, change: Partial<Module>) => setModules(modules.map((m, j) => (j === i ? { ...m, ...change } : m)));

  async function submit(values: Values) {
    const text = (name: string) => (values[name] ?? "").trim();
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
    const saved = editing ? await api.put<{ id: string }>(`programs/${program?.id}`, body) : await api.post<{ id: string }>("programs", body);
    const id = saved.data?.id ?? program?.id;
    if (!saved.success || !id) return saved;
    const done = await api.put(`programs/${id}/modules`, { modules });
    return done.success ? { ...done, data: { id } } : { ...done, data: null };
  }

  return (
    <form onSubmit={form.handle(submit, (data) => {
      router.push(`/programs/${data?.id ?? program?.id}`);
      router.refresh();
    })} className="flex flex-col gap-5">
      <section className="ai-card form-sec">
        <div className="form-sec-h"><span className="step-n ai-mono">1</span><h2>{t("basics")}</h2></div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t("titleAr")} defaultValue={program?.titleAr ?? ""} dir="rtl" maxLength={200} {...form.field("titleAr")} />
          <Field label={t("titleEn")} defaultValue={program?.title} required dir="ltr" maxLength={200} {...form.field("title")} />
          <Field label={t("code")} defaultValue={program?.code} required dir="ltr" maxLength={30} hint={t("codeHint")} {...form.field("code")} />
          <Select label={t("category")} defaultValue={program?.category ?? "Course"} {...form.field("category")}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{t(`categories.${c}`)}</option>)}
          </Select>
          <Field label={t("hours")} type="number" min={0} defaultValue={program?.hours ?? 0} dir="ltr" {...form.field("hours")} />
          <Field label={t("fee")} type="number" min={0} step="0.01" defaultValue={program?.fee ?? 0} dir="ltr" {...form.field("fee")} />
          <Field label={t("validity")} type="number" min={1} defaultValue={program?.validityMonths ?? ""} dir="ltr" hint={t("validityHint")} {...form.field("validityMonths")} />
          <Select label={t("status")} defaultValue={program?.status ?? "Draft"} {...form.field("status")}>
            {STATUSES.map((s) => <option key={s} value={s}>{t(`statuses.${s}`)}</option>)}
          </Select>
          <Textarea label={t("descriptionAr")} defaultValue={program?.descriptionAr ?? ""} dir="rtl" rows={3} maxLength={4000} {...form.field("descriptionAr")} />
          <Textarea label={t("descriptionEn")} defaultValue={program?.description ?? ""} dir="ltr" rows={3} maxLength={4000} {...form.field("description")} />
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
      <FormFooter form={form} submit={editing ? t("save") : t("create")} className="flex flex-wrap justify-end gap-3"
        cancel={{ label: common("cancel"), onClick: () => router.back() }} />
    </form>
  );
}
