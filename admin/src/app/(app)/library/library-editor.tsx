"use client";

import { Pencil, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import { Dialog } from "@/components/dialog";
import { FormFooter, useForm, type Values } from "@/components/form";
import { Button, Field, Select, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";

const KINDS = ["Guide", "Policy", "Form", "Report"] as const;
type Item = { id: string; title: string; titleAr?: string | null; kind: string; summary?: string | null; pageCount?: number | null };

// Adding a document to the library (the file and what the grid shows about it), or correcting what the grid shows.
// The file of an existing item is not replaced: a new version is a new item. Limits follow UpdateLibraryItemDtoValidator.
export function LibraryEditor({ item }: { item?: Item }) {
  const t = useTranslations("library");
  const common = useTranslations("common");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const idPrefix = useId();

  function check(values: Values): Record<string, rules.RuleError> {
    return {
      title: rules.first(rules.required(values.title), rules.maxLength(values.title, 200)),
      titleAr: rules.maxLength(values.titleAr, 200),
      summary: rules.maxLength(values.summary, 1000),
    };
  }
  const form = useForm<unknown>({ idPrefix, fields: ["file", "title", "titleAr", "kind", "summary", "pageCount"], check, success: item ? common("saved") : t("added") });

  return (
    <>
      {item ? (
        <Button variant="outline" size="sm" onClick={() => setOpen(true)}><Pencil size={14} aria-hidden />{common("edit")}</Button>
      ) : (
        <Button onClick={() => setOpen(true)}><Upload size={16} aria-hidden />{t("add")}</Button>
      )}
      <Dialog open={open} onClose={() => setOpen(false)} tone="info" title={item ? t("editTitle") : t("add")}>
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={form.handle(async (values, data) => {
            const fields = { title: values.title?.trim(), titleAr: values.titleAr?.trim() || null, kind: values.kind, summary: values.summary?.trim() || null, pageCount: values.pageCount ? Number(values.pageCount) : null };
            let result;
            if (item) result = await api.put(`library/${item.id}`, fields);
            else {
              for (const [k, v] of Object.entries(fields)) if (v === null) data.delete(k);
              result = await api.upload("library", data);
            }
            if (result.success) { setOpen(false); router.refresh(); }
            return result;
          })}
        >
          {item ? null : <Field label={t("file")} required type="file" accept=".pdf,.doc,.docx" {...form.field("file")} />}
          <Field label={t("itemTitle")} required maxLength={200} defaultValue={item?.title} {...form.field("title")} />
          <Field label={t("itemTitleAr")} dir="rtl" maxLength={200} defaultValue={item?.titleAr ?? ""} {...form.field("titleAr")} />
          <Select label={t("kind")} defaultValue={item?.kind ?? "Guide"} {...form.field("kind")}>
            {KINDS.map((k) => <option key={k} value={k}>{t(`kinds.${k}`)}</option>)}
          </Select>
          <Field label={t("pageCount")} type="number" min={1} dir="ltr" defaultValue={item?.pageCount ?? ""} {...form.field("pageCount")} />
          <Textarea label={t("summary")} maxLength={1000} defaultValue={item?.summary ?? ""} {...form.field("summary")} />
          <FormFooter form={form} submit={item ? common("save") : t("add")} cancel={{ label: common("cancel"), onClick: () => setOpen(false) }} />
        </form>
      </Dialog>
    </>
  );
}
