"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

import { FormFooter, useForm, type Values } from "@/components/form";
import { Field } from "@/components/ui";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";

export type Category = { id?: string; slug?: string; name?: string; nameAr?: string | null; order?: number; isActive?: boolean };

// A category's name in both languages, its order in the reader, and whether it is offered at all. The slug is fixed
// once the category exists, because published links carry it.
export function CategoryForm({ category }: { category?: Category }) {
  const t = useTranslations("journal.categoryForm");
  const common = useTranslations("common");
  const router = useRouter();
  const editing = Boolean(category?.id);

  // UpsertMagazineCategoryDtoValidator: the English name is required, both names are 120 characters at most, and the
  // slug is 64, which is what the column holds. The input used to allow 80, so a 70-character slug passed the form
  // and came back refused.
  function check(values: Values): Record<string, rules.RuleError> {
    return {
      name: rules.first(rules.required(values.name), rules.maxLength(values.name, 120)),
      nameAr: rules.maxLength(values.nameAr, 120),
      slug: rules.maxLength(values.slug, 64),
    };
  }

  const form = useForm<unknown>({
    fields: ["name", "nameAr", "slug", "order"],
    check,
    success: editing ? t("saved") : t("created"),
  });

  return (
    <form
      className="flex flex-wrap items-end gap-4"
      noValidate
      onSubmit={form.handle(async (values, data) => {
        const text = (name: string) => (values[name] ?? "").trim();
        const body = {
          ...(editing ? {} : { slug: text("slug") || null }),
          name: text("name"),
          nameAr: text("nameAr") || null,
          order: Number(text("order") || 0),
          isActive: data.get("isActive") !== null,
        };
        const result = editing ? await api.put(`magazine/categories/${category?.id}`, body) : await api.post("magazine/categories", body);
        if (result.success) router.refresh();
        return result;
      })}
    >
      {editing ? null : <Field label={t("slug")} hint={t("slugHint")} dir="ltr" maxLength={64} className="w-56" {...form.field("slug")} />}
      <Field label={t("name")} hint={t("nameHint")} required maxLength={120} defaultValue={category?.name} className="w-64" {...form.field("name")} />
      <Field label={t("nameAr")} hint={t("nameArHint")} dir="rtl" maxLength={120} defaultValue={category?.nameAr ?? ""} className="w-64" {...form.field("nameAr")} />
      <Field label={t("order")} hint={t("orderHint")} type="number" min={0} defaultValue={category?.order ?? 0} className="w-24" {...form.field("order")} />
      <label className="flex h-11 items-center gap-2 text-sm text-ink">
        <input type="checkbox" name="isActive" defaultChecked={category?.isActive ?? true} />
        {t("active")}
      </label>
      <FormFooter form={form} submit={editing ? t("save") : t("create")} className="flex items-end gap-3" />
    </form>
  );
}
