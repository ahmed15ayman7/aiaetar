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
  delivery?: string | null; level?: string | null; siteCategory?: string | null; imagePath?: string | null;
};

// A picture uploaded here lives behind the API's public route, which serves it only once the programme is published;
// the admin shows it through the signed-in file route (its CSP allows only its own origin). A link elsewhere has no preview.
const IMAGE_ROUTE = /\/api\/v1\/public\/programs\/images\/([0-9a-f-]{36})$/;
const preview = (url: string) => url.match(IMAGE_ROUTE)?.[1];



// Add or edit a programme (prototype ProgramForm): details, price and validity, then its modules in order.
// The modules are saved with their own request after the programme, because the backend replaces them as a set.
export function ProgramForm({ program }: { program?: Program }) {
  const t = useTranslations("programs");
  const common = useTranslations("common");
  const router = useRouter();
  const editing = Boolean(program?.id);
  const [modules, setModules] = useState<Module[]>(program?.modules ?? []);
  const [image, setImage] = useState(program?.imagePath ?? "");
  const form = useForm<{ id: string }>({
    fields: ["code", "title", "titleAr", "description", "descriptionAr", "category", "status", "hours", "validityMonths", "fee", "modules", "imagePath"],
    success: editing ? common("saved") : t("created"),
    autosave: editing,
  });

  const edit = (i: number, change: Partial<Module>) => setModules(modules.map((m, j) => (j === i ? { ...m, ...change } : m)));

  async function submit(values: Values, data: FormData) {
    const text = (name: string) => (values[name] ?? "").trim();
    let imagePath = text("imagePath") || null;
    const file = data.get("image");
    if (file instanceof File && file.size > 0) {
      const upload = new FormData();
      upload.append("file", file);
      const uploaded = await api.upload<{ url: string }>("programs/images", upload);
      if (!uploaded.success) return { ...uploaded, data: null };
      imagePath = uploaded.data?.url ?? null;
      // Uploaded once: the link field now holds it, and an auto save that follows doesn't send the file again.
      const link = document.getElementById("f-imagePath");
      if (link instanceof HTMLInputElement) link.value = imagePath ?? "";
      const input = document.getElementById("f-image");
      if (input instanceof HTMLInputElement) input.value = "";
      setImage(imagePath ?? "");
    }
    const body = {
      code: text("code"),
      title: text("title"),
      titleAr: text("titleAr") || null,
      description: text("description") || null,
      descriptionAr: text("descriptionAr") || null,
      category: text("category"),
      status: text("status"),
      hours: text("hours") ? Number(text("hours")) : null,
      validityMonths: text("validityMonths") ? Number(text("validityMonths")) : null,
      fee: Number(text("fee")) || 0,
      imagePath,
      // The API replaces every field on save; these are set on the public site's side, so they go back as they came.
      delivery: program?.delivery ?? null,
      level: program?.level ?? null,
      siteCategory: program?.siteCategory ?? null,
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
          <Field label={t("hours")} type="number" min={1} defaultValue={program?.hours ?? ""} dir="ltr" {...form.field("hours")} />
          <Field label={t("fee")} type="number" min={0} step="0.01" defaultValue={program?.fee ?? 0} dir="ltr" {...form.field("fee")} />
          <Field label={t("validity")} type="number" min={1} defaultValue={program?.validityMonths ?? ""} dir="ltr" hint={t("validityHint")} {...form.field("validityMonths")} />
          <Select label={t("statusCol")} defaultValue={program?.status ?? "Draft"} {...form.field("status")}>
            {STATUSES.map((s) => <option key={s} value={s}>{t(`statuses.${s}`)}</option>)}
          </Select>
          <Textarea label={t("descriptionAr")} defaultValue={program?.descriptionAr ?? ""} dir="rtl" rows={3} maxLength={4000} {...form.field("descriptionAr")} />
          <Textarea label={t("descriptionEn")} defaultValue={program?.description ?? ""} dir="ltr" rows={3} maxLength={4000} {...form.field("description")} />
          <div className="flex flex-col gap-3 sm:col-span-2">
            <Field label={t("imagePath")} hint={t("imagePathHint")} defaultValue={program?.imagePath ?? ""} dir="ltr" maxLength={400}
              {...form.field("imagePath")} onInput={(e) => { form.field("imagePath").onInput(e); setImage(e.currentTarget.value); }} />
            <Field label={t("imageUpload")} hint={t("imageUploadHint")} name="image" id="f-image" type="file" accept="image/jpeg,image/png" onInput={form.field("image").onInput} />
            {/* eslint-disable-next-line @next/next/no-img-element -- a BFF-served upload, not a build-time asset */}
            {preview(image) ? <img src={`/api/backend/files/${preview(image)}`} alt={t("imagePreview")} className="max-h-48 rounded-lg object-cover" style={{ inlineSize: "fit-content" }} /> : null}
          </div>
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
