"use client";

import { CircleCheck, Pencil, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import { DeleteButton } from "@/components/delete-button";
import { Dialog } from "@/components/dialog";
import { FormFooter, useAction, useForm, type Values } from "@/components/form";
import { Button, Field, Select } from "@/components/ui";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";

const CATEGORIES = ["Venue", "Printing", "Marketing", "Hosting", "Salaries", "Equipment", "Other"] as const;
export type Expense = { id: string; category: string; description: string; amount: number; dueAt: string };

// Recording an expense, or correcting one before it is paid (CreateExpenseDtoValidator: a known category, a
// description of 500 characters at most, an amount above zero, a due date).
// `item` draws the edit trigger as an entry of the row's actions menu.
export function ExpenseEditor({ expense, item = false }: { expense?: Expense; item?: boolean }) {
  const t = useTranslations("expenses");
  const common = useTranslations("common");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const idPrefix = useId();

  function check(values: Values): Record<string, rules.RuleError> {
    return {
      description: rules.first(rules.required(values.description), rules.maxLength(values.description, 500)),
      amount: Number(values.amount) > 0 ? null : { key: "required" },
      dueAt: rules.required(values.dueAt),
    };
  }
  const form = useForm<unknown>({ idPrefix, fields: ["category", "description", "amount", "dueAt"], check, success: expense ? common("saved") : t("created") });

  return (
    <>
      {item ? (
        <button type="button" role="menuitem" className="ai-menu-i" onClick={() => setOpen(true)}><Pencil className="ai-icon" aria-hidden />{common("edit")}</button>
      ) : expense ? (
        <Button variant="outline" size="sm" onClick={() => setOpen(true)}><Pencil size={14} aria-hidden />{common("edit")}</Button>
      ) : (
        <Button onClick={() => setOpen(true)}><Plus size={16} aria-hidden />{t("add")}</Button>
      )}
      <Dialog open={open} onClose={() => setOpen(false)} tone="info" title={expense ? t("editTitle") : t("add")}>
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={form.handle(async (values) => {
            const body = { category: values.category, description: values.description?.trim(), amount: Number(values.amount), dueAt: values.dueAt };
            const result = expense ? await api.put(`expenses/${expense.id}`, body) : await api.post("expenses", body);
            if (result.success) { setOpen(false); router.refresh(); }
            return result;
          })}
        >
          <Select label={t("category")} defaultValue={expense?.category ?? "Other"} {...form.field("category")}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{t(`categories.${c}`)}</option>)}
          </Select>
          <Field label={t("description")} required maxLength={500} defaultValue={expense?.description} {...form.field("description")} />
          <Field label={t("amount")} required type="number" min={0} step="0.01" dir="ltr" defaultValue={expense?.amount} {...form.field("amount")} />
          <Field label={t("dueAt")} required type="date" dir="ltr" defaultValue={expense?.dueAt.slice(0, 10)} {...form.field("dueAt")} />
          <FormFooter form={form} submit={expense ? common("save") : t("add")} cancel={{ label: common("cancel"), onClick: () => setOpen(false) }} />
        </form>
      </Dialog>
    </>
  );
}

// An unpaid row's menu items: correct it, mark it paid today, or delete it. A paid expense is part of the books and
// has none.
export function ExpenseRowActions({ expense }: { expense: Expense }) {
  const t = useTranslations("expenses");
  const router = useRouter();
  const action = useAction();
  return (
    <>
      <ExpenseEditor expense={expense} item />
      <button type="button" role="menuitem" className="ai-menu-i" disabled={action.busy}
        onClick={() => void action.run(() => api.post(`expenses/${expense.id}/pay`, {}), t("markedPaid"), () => router.refresh())}>
        <CircleCheck className="ai-icon" aria-hidden />{t("markPaid")}
      </button>
      <DeleteButton path={`expenses/${expense.id}`} item />
    </>
  );
}
