import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import { DemoNote } from "@/components/demo-note";
import { Card, PageHead } from "@/components/ui";
import { StatCard } from "@/components/stat-card";
import { LineChart } from "@/components/line-chart";
import { issuanceByMonth } from "@/lib/demo";
import { Award, BadgeCheck, ShieldCheck } from "lucide-react";
import { currentUser } from "@/lib/server/current-user";

// The walkthrough's reports screen: the monthly issuance chart and the period figures. Sample data until the
// reporting endpoint exists.
export default async function ReportsPage() {
  const me = await currentUser();
  if (!me.permissions.includes("audit.view") && !me.permissions.includes("certificates.view")) notFound();
  const t = await getTranslations("reports");
  const locale = await getLocale();
  const months = Array.from({ length: 12 }, (_, m) => new Intl.DateTimeFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-US", { month: "short", timeZone: "UTC" }).format(Date.UTC(2026, m, 1)));
  const { thisYear, lastYear } = issuanceByMonth;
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
      <Card title={t("monthly")}>
        <LineChart thisYear={thisYear} lastYear={lastYear} label={t("monthly")} seriesLabels={[t("seriesThis"), t("seriesLast")]} monthLabels={months} />
      </Card>
    </div>
  );
}
