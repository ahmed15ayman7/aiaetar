import { FileCheck2, Stamp, Wallet } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { Card, buttonClass } from "@/components/ui";
import { StatCard } from "@/components/stat-card";
import { visibleSections } from "@/lib/navigation";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";

type Count = { totalItems: number };

export default async function HomePage() {
  const me = await currentUser();
  const can = (p: string) => me.permissions.includes(p);
  // Scope R1: the CEO's first card is "مستني اعتمادك" (drafts and corrections + transfers). One row each is enough,
  // the backend counts.
  const [t, nav, docs, transfers] = await Promise.all([
    getTranslations("home"),
    getTranslations("nav"),
    can("certificates.approve") ? backendGet<Count>("certificates/approvals?pageSize=1") : null,
    can("payments.confirm") ? backendGet<Count>("enrollments?paymentStatus=ReceiptSubmitted&pageSize=1") : null,
  ]);
  const waiting = [
    docs ? { label: t("waitingDocs"), count: docs.data?.totalItems ?? 0, href: "/approvals?tab=docs" } : null,
    transfers ? { label: t("waitingTransfers"), count: transfers.data?.totalItems ?? 0, href: "/approvals?tab=pay" } : null,
  ].filter((x) => x !== null);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-[30px] font-bold leading-[42px] text-heading">{t("welcome", { name: me.fullName })}</h1>
        {me.roleDisplayName ? <p className="text-sm text-ink-muted">{t("role", { role: me.roleDisplayName })}</p> : null}
      </div>
      {waiting.length ? (
        <section aria-labelledby="queue" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="queue" className="text-lg font-bold text-heading">{nav("approvals")}</h2>
            <Link href="/approvals" className={buttonClass("primary")}>
              <Stamp size={16} aria-hidden />
              {t("openQueue")}
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {docs ? <StatCard label={t("waitingDocs")} value={docs.data?.totalItems ?? 0} icon={FileCheck2} tone="pending" /> : null}
            {transfers ? <StatCard label={t("waitingTransfers")} value={transfers.data?.totalItems ?? 0} icon={Wallet} tone="gold" /> : null}
          </div>
        </section>
      ) : null}
      <Card title={nav("sections")}>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visibleSections(me.permissions).map(({ id, href, icon: Icon }) => (
            <li key={id}>
              <Link href={href} className="flex items-center gap-3 rounded-lg border border-line p-4 text-ink transition-colors hover:bg-gold-pale hover:text-navy">
                <Icon size={18} aria-hidden className="text-accent-ink" />
                <span className="font-semibold">{nav(id)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
