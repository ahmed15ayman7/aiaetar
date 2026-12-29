"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Dialog } from "@/components/dialog";
import { FormFooter, useForm } from "@/components/form";
import { Button, Field } from "@/components/ui";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";

// Adds a holding company to the list a facility picks its own from.
export function NewHolding() {
  const t = useTranslations("facility");
  const common = useTranslations("common");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const form = useForm<unknown>({
    fields: ["name", "nameAr"], idPrefix: "holding", success: t("holdingAdded"),
    check: (v) => ({ name: rules.first(rules.required(v.name), rules.maxLength(v.name, 200)), nameAr: rules.maxLength(v.nameAr, 200) }),
  });
  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>{t("newHolding")}</Button>
      <Dialog open={open} onClose={() => setOpen(false)} tone="info" title={t("newHolding")}>
        {open ? (
          <form noValidate className="flex flex-col gap-4" onSubmit={form.handle((v) => api.post("holdings", { name: v.name.trim(), nameAr: v.nameAr.trim() || null }), () => { setOpen(false); router.refresh(); })}>
            <Field label={t("name")} required maxLength={200} dir="ltr" {...form.field("name")} />
            <Field label={t("nameAr")} maxLength={200} dir="rtl" {...form.field("nameAr")} />
            <FormFooter form={form} submit={t("addHolding")} cancel={{ label: common("cancel"), onClick: () => setOpen(false) }} />
          </form>
        ) : null}
      </Dialog>
    </>
  );
}
