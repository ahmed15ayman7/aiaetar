import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { DemoNote } from "@/components/demo-note";
import { Card, PageHead, StatusBadge } from "@/components/ui";
import { expenses } from "@/lib/demo";
import { day } from "@/lib/format";
import { currentUser } from "@/lib/server/current-user";

// The walkthrough's expenses screen: sample data until the backend has an endpoint for it (src/lib/demo.ts).
export default async function ExpensesPage() {
  const me = await currentUser();
  if (!me.permissions.includes("payments.confirm") && !me.permissions.includes("audit.view")) notFound();
  const t = await getTranslations("expenses");
  const money = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n);
  const paid = expenses.filter((e) => e.status === "Paid").reduce((s, e) => s + e.amount, 0);

  return (
    <div className="flex flex-col gap-6">
      <PageHead title={t("title")} subtitle={t("subtitle")} />
      <DemoNote />
      <Card title={t("register")} extra={<span className="text-sm text-ink-muted">{t("paidTotal", { total: money(paid) })}</span>}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-ink-muted">
              <tr className="border-b border-line">
                {[t("reference"), t("category"), t("description"), t("amount"), t("paidAt"), t("statusLabel")].map((h) => (
                  <th key={h} className="whitespace-nowrap px-2 py-2 text-start font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {expenses.map((e) => (
                <tr key={e.id} className="border-b border-line last:border-0 hover:bg-surface-sunken">
                  <td className="px-2 py-3 font-mono text-[13px]"><span dir="ltr">{e.reference}</span></td>
                  <td className="px-2 py-3">{e.category}</td>
                  <td className="px-2 py-3 text-ink-muted">{e.description}</td>
                  <td className="px-2 py-3 font-mono">{money(e.amount)}</td>
                  <td className="px-2 py-3 font-mono text-ink-muted">{day(e.paidAt)}</td>
                  <td className="px-2 py-3"><StatusBadge status={e.status} label={t(`status.${e.status}`)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
