import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import { Card, PageHead } from "@/components/ui";
import { StatCard } from "@/components/stat-card";
import { LineChart } from "@/components/line-chart";
import { Award, BadgeCheck, ShieldCheck } from "lucide-react";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";

type Summary = {
  year: number;
  issuedThisYear: number;
  issuedLastYear: number;
  issuedByMonthThisYear: number[];
  issuedLastYearMonths: number[];
  verificationsThisYear: number;
  openVerificationReports: number;
};

// The walkthrough's reports screen, counted from the registers: certificates and other documents with an issue date
// in the year, the checks on the public verification page, and the reports from that page still waiting for review.
// If the figures cannot be read, the page says so rather than showing a zero that looks like a real count.
export default async function ReportsPage() {
  const me = await currentUser();
  if (!me.permissions.includes("reports.view")) notFound();
  const [t, locale, summary] = await Promise.all([getTranslations("reports"), getLocale(), backendGet<Summary>("reports/summary")]);
  const data = summary.success ? summary.data : null;
  // The verification log and reports are quality.view records; the cards open them only for someone who may read them.
  const quality = me.permissions.includes("quality.view");

  if (!data) {
    return (
      <div className="flex flex-col gap-6">
        <PageHead title={t("title")} subtitle={t("subtitle")} />
        <Card title={t("unavailable")}>
          <p role="alert" className="text-ink-muted">{t("loadFailed")}</p>
        </Card>
      </div>
    );
  }

  const monthFormat = new Intl.DateTimeFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-US", { month: "short", timeZone: "UTC" });
  const months = Array.from({ length: 12 }, (_, m) => monthFormat.format(Date.UTC(data.year, m, 1)));
  const lastYear = data.year - 1;
  const chartHasRows = data.issuedByMonthThisYear.some((n) => n > 0) || data.issuedLastYearMonths.some((n) => n > 0);

  return (
    <div className="flex flex-col gap-6">
      <PageHead title={t("title")} subtitle={t("subtitle")} />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={t("issued")} value={data.issuedThisYear} icon={Award} tone="gold" series={data.issuedByMonthThisYear}
          href={me.permissions.includes("certificates.view") ? "/certificates" : undefined} />
        <StatCard label={t("verified")} value={data.verificationsThisYear} icon={ShieldCheck} tone="valid"
          href={quality ? `/reports/verifications?from=${data.year}-01-01` : undefined} />
        <StatCard label={t("openIssues")} value={data.openVerificationReports} icon={BadgeCheck} tone="pending"
          href={quality ? "/reports/verification-reports?status=New" : undefined} />
      </div>
      <Card title={t("monthlyYear", { year: data.year })}>
        {chartHasRows ? (
          <LineChart
            thisYear={data.issuedByMonthThisYear}
            lastYear={data.issuedLastYearMonths}
            label={t("monthlyYear", { year: data.year })}
            seriesLabels={[t("seriesThis", { year: data.year }), t("seriesLast", { lastYear })]}
            monthLabels={months}
          />
        ) : (
          <p className="text-ink-muted">{t("emptyNote", { year: data.year })}</p>
        )}
      </Card>
      <p className="text-xs text-ink-muted">{t("source")}</p>
    </div>
  );
}
