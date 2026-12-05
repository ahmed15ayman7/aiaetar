import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { DemoNote } from "@/components/demo-note";
import { Card, PageHead, StatusBadge } from "@/components/ui";
import { paymentRequests } from "@/lib/demo";
import { day } from "@/lib/format";
import { currentUser } from "@/lib/server/current-user";

// The walkthrough's payment requests screen. No backend endpoint exists yet, so the rows are sample data and the
// page says so - see src/lib/demo.ts.
export default async function PaymentsPage() {
  const me = await currentUser();
  if (!me.permissions.includes("payments.confirm") && !me.permissions.includes("certificates.view")) notFound();
  const t = await getTranslations("payments");
  const money = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n);
  const total = paymentRequests.filter((p) => p.status === "Confirmed").reduce((s, p) => s + p.amount, 0);

  return (
    <div className="flex flex-col gap-6">
      <PageHead title={t("title")} subtitle={t("subtitle")} />
      <DemoNote />
      <Card title={t("register")} extra={<span className="text-sm text-ink-muted">{t("confirmedTotal", { total: money(total) })}</span>}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-ink-muted">
              <tr className="border-b border-line">
                {[t("reference"), t("payer"), t("program"), t("amount"), t("method"), t("submittedAt"), t("statusLabel")].map((h) => (
                  <th key={h} className="whitespace-nowrap px-2 py-2 text-start font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {paymentRequests.map((p) => (
                <tr key={p.id} className="border-b border-line last:border-0 hover:bg-surface-sunken">
                  <td className="px-2 py-3 font-mono text-[13px]"><span dir="ltr">{p.reference}</span></td>
                  <td className="px-2 py-3">{p.payer}</td>
                  <td className="px-2 py-3 text-ink-muted">{p.program}</td>
                  <td className="px-2 py-3 font-mono">{money(p.amount)}</td>
                  <td className="px-2 py-3 text-ink-muted">{t(`methods.${p.method}`)}</td>
                  <td className="px-2 py-3 font-mono text-ink-muted">{day(p.submittedAt)}</td>
                  <td className="px-2 py-3"><StatusBadge status={p.status} label={t(`status.${p.status}`)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
