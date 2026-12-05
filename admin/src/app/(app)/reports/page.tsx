import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { DemoNote } from "@/components/demo-note";
import { Card, PageHead } from "@/components/ui";
import { StatCard } from "@/components/stat-card";
import { issuanceByMonth } from "@/lib/demo";
import { Award, BadgeCheck, ShieldCheck } from "lucide-react";
import { currentUser } from "@/lib/server/current-user";

// The walkthrough's reports screen: the monthly issuance chart and the period figures. Sample data until the
// reporting endpoint exists.
export default async function ReportsPage() {
  const me = await currentUser();
  if (!me.permissions.includes("audit.view") && !me.permissions.includes("certificates.view")) notFound();
  const t = await getTranslations("reports");
  const { thisYear, lastYear } = issuanceByMonth;
  const max = Math.max(...thisYear, ...lastYear);
  const total = thisYear.reduce((s, n) => s + n, 0);

  return (
    <div className="flex flex-col gap-6">
      <PageHead title={t("title")} subtitle={t("subtitle")} />
      <DemoNote />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={t("issued")} value={total} icon={Award} tone="gold" series={thisYear} />
        <StatCard label={t("verified")} value={2418} icon={ShieldCheck} tone="valid" />
        <StatCard label={t("openIssues")} value={6} icon={BadgeCheck} tone="pending" />
      </div>
      <Card title={t("monthly")} extra={<span className="text-sm text-ink-muted">{t("legend")}</span>}>
        <div className="flex h-56 items-end gap-2" role="img" aria-label={t("monthly")}>
          {thisYear.map((value, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-1">
              <div className="flex h-44 w-full items-end justify-center gap-1">
                <span className="w-1/2 rounded-t bg-accent" style={{ height: `${(value / max) * 100}%` }} title={`${value}`} />
                <span className="w-1/2 rounded-t bg-line-strong/60" style={{ height: `${(lastYear[i] / max) * 100}%` }} title={`${lastYear[i]}`} />
              </div>
              <span className="font-mono text-[11px] text-ink-muted">{i + 1}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
