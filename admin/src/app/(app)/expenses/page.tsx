import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Register } from "@/components/register";
import { StatusBadge } from "@/components/ui";
import { day } from "@/lib/format";
import { currentUser } from "@/lib/server/current-user";
import { ExpenseEditor, ExpenseRowActions } from "./expense-actions";

type Row = {
  id: string;
  reference: string;
  category: "Venue" | "Printing" | "Marketing" | "Hosting" | "Salaries" | "Equipment" | "Other";
  description: string;
  amount: number;
  dueAt: string;
  paidAt?: string | null;
  status: "Paid" | "Scheduled" | "Overdue";
};

const STATUSES = ["Scheduled", "Overdue", "Paid"] as const;
const CATEGORIES = ["Venue", "Printing", "Marketing", "Hosting", "Salaries", "Equipment", "Other"] as const;
const money = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(n);

// The institute's operating expenses, read from the expenses API. Status is not a column: the API works it out from
// the due and paid dates, so an unpaid row past its date shows overdue without anyone touching it.
export default async function ExpensesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await currentUser();
  if (!me.permissions.includes("payments.confirm")) notFound();
  const [t, f] = await Promise.all([getTranslations("expenses"), searchParams]);

  return (
    <Register<Row>
      path="/expenses"
      endpoint="expenses"
      title={t("title")}
      subtitle={t("subtitle")}
      searchLabel={t("title")}
      searchable={false}
      actions={<ExpenseEditor />}
      filters={f}
      toQuery={(x): Record<string, string> => ({
        ...(x.status && (STATUSES as readonly string[]).includes(x.status) ? { status: x.status } : {}),
        ...(x.category && (CATEGORIES as readonly string[]).includes(x.category) ? { category: x.category } : {}),
      })}
      chips={[
        { param: "status", label: t("statusLabel"), options: STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) })) },
        { param: "category", label: t("category"), options: CATEGORIES.map((c) => ({ value: c, label: t(`categories.${c}`) })) },
      ]}
      emptyText={t("empty")}
      rowKey={(r) => r.id}
      rowActions={(r) => (r.paidAt ? [] : [{ kind: "custom", key: "expense", node: <ExpenseRowActions expense={r} /> }])}
      columns={[
        { label: t("reference"), cell: (r) => <span className="font-mono text-[13px]" dir="ltr">{r.reference}</span> },
        { label: t("category"), cell: (r) => <span className="text-ink">{t(`categories.${r.category}`)}</span> },
        { label: t("description"), cell: (r) => <span className="text-ink-muted">{r.description}</span> },
        { label: t("amount"), cell: (r) => <span className="font-mono">{money(r.amount)}</span> },
        { label: t("dueAt"), cell: (r) => <span className="font-mono text-ink-muted">{day(r.dueAt)}</span> },
        { label: t("paidAt"), cell: (r) => <span className="font-mono text-ink-muted">{r.paidAt ? day(r.paidAt) : "—"}</span> },
        { label: t("statusLabel"), cell: (r) => <StatusBadge status={r.status} label={t(`status.${r.status}`)} /> },
      ]}
    />
  );
}
