"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Alert, Button, Field } from "@/components/ui";
import { api } from "@/lib/api";

export type Category = { id?: string; slug?: string; name?: string; nameAr?: string | null; order?: number; isActive?: boolean };

// A category's name in both languages, its order in the reader, and whether it is offered at all. The slug is fixed
// once the category exists, because published links carry it.
export function CategoryForm({ category }: { category?: Category }) {
  const t = useTranslations("journal.categoryForm");
  const common = useTranslations("common");
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const editing = Boolean(category?.id);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const body = {
      ...(editing ? {} : { slug: text("slug") || null }),
      name: text("name"),
      nameAr: text("nameAr") || null,
      order: Number(text("order") || 0),
      isActive: form.get("isActive") !== null,
    };
    setBusy(true);
    setError(null);
    const result = editing ? await api.put(`magazine/categories/${category?.id}`, body) : await api.post("magazine/categories", body);
    setBusy(false);
    if (!result.success) return setError(Object.values(result.errors ?? {}).flat()[0] ?? result.message ?? common("error"));
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-4">
      {editing ? null : <Field name="slug" label={t("slug")} hint={t("slugHint")} dir="ltr" maxLength={80} className="w-56" />}
      <Field name="name" label={t("name")} required maxLength={120} defaultValue={category?.name} className="w-64" />
      <Field name="nameAr" label={t("nameAr")} dir="rtl" maxLength={120} defaultValue={category?.nameAr ?? ""} className="w-64" />
      <Field name="order" label={t("order")} type="number" min={0} defaultValue={category?.order ?? 0} className="w-24" />
      <label className="flex h-11 items-center gap-2 text-sm text-ink">
        <input type="checkbox" name="isActive" defaultChecked={category?.isActive ?? true} />
        {t("active")}
      </label>
      <Button type="submit" disabled={busy}>{busy ? common("loading") : editing ? t("save") : t("create")}</Button>
      {error ? <Alert>{error}</Alert> : null}
    </form>
  );
}
