"use client";

import { RotateCcw, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import { Dialog } from "@/components/dialog";
import { FormFooter, useAction, useForm, type Values } from "@/components/form";
import { Field } from "@/components/ui";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";

// A bin row's menu items: put the record back, or delete it for good after the 2FA code
// (PurgeRecycleBinItemDtoValidator wants the six digits).
export function BinActions({ kind, id, title }: { kind: string; id: string; title: string }) {
  const t = useTranslations("recycleBin");
  const common = useTranslations("common");
  const router = useRouter();
  const action = useAction();
  const [open, setOpen] = useState(false);
  const idPrefix = useId();
  const check = (values: Values): Record<string, rules.RuleError> => ({ code: rules.twoFactorCode(values.code) });
  const form = useForm<unknown>({ idPrefix, fields: ["twoFactorCode"], toField: { twoFactorCode: "code" }, check, success: t("purged") });

  return (
    <>
      <button type="button" role="menuitem" className="ai-menu-i" disabled={action.busy}
        onClick={() => void action.run(() => api.post(`recycle-bin/${kind}/${id}/restore`, {}), t("restored"), () => router.refresh())}>
        <RotateCcw className="ai-icon" aria-hidden />{t("restore")}
      </button>
      <button type="button" role="menuitem" className="ai-menu-i danger" onClick={() => { form.reset(); setOpen(true); }}>
        <Trash2 className="ai-icon" aria-hidden />{t("purge")}
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={t("purgeTitle")} body={t("purgeNotice", { title })}>
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={form.handle(async (values) => {
            const result = await api.post(`recycle-bin/${kind}/${id}/purge`, { twoFactorCode: values.code });
            if (result.success) { setOpen(false); router.refresh(); }
            return result;
          })}
        >
          <Field label={t("code")} required inputMode="numeric" autoComplete="one-time-code" autoFocus hint={t("codeHint")} {...form.field("code")} />
          <FormFooter form={form} submit={t("purgeConfirm")} cancel={{ label: common("cancel"), onClick: () => setOpen(false) }} />
        </form>
      </Dialog>
    </>
  );
}
