"use client";

import { Pencil } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import { Dialog } from "@/components/dialog";
import { FormFooter, useForm, type Values } from "@/components/form";
import { Button, Field, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";

type TextField = { name: string; label: string; value?: string | null; max: number; rtl?: boolean; long?: boolean; type?: string };

// Correcting the free text of a draft (a badge's scope, a document's title and summary): a dialog that PUTs the
// fields it shows. An empty field is sent as null, which the API reads as "none".
export function TextEditor({ path, title, fields }: { path: string; title: string; fields: TextField[] }) {
  const common = useTranslations("common");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const idPrefix = useId();
  const form = useForm<unknown>({ idPrefix,
    fields: fields.map((f) => f.name),
    check: (values: Values) => Object.fromEntries(fields.map((f) => [f.name, rules.maxLength(values[f.name], f.max)])),
    success: common("saved"),
  });

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}><Pencil size={16} aria-hidden />{common("edit")}</Button>
      <Dialog open={open} onClose={() => setOpen(false)} tone="info" title={title}>
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={form.handle(async (values) => {
            const result = await api.put(path, Object.fromEntries(fields.map((f) => [f.name, values[f.name]?.trim() || null])));
            if (result.success) { setOpen(false); router.refresh(); }
            return result;
          })}
        >
          {fields.map((f) => {
            const props = { label: f.label, maxLength: f.max, defaultValue: f.value ?? "", dir: f.rtl ? "rtl" : undefined, ...form.field(f.name) };
            return f.long ? <Textarea key={f.name} {...props} /> : <Field key={f.name} type={f.type} {...props} />;
          })}
          <FormFooter form={form} submit={common("save")} cancel={{ label: common("cancel"), onClick: () => setOpen(false) }} />
        </form>
      </Dialog>
    </>
  );
}
