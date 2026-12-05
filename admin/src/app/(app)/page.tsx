import { Stamp } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { Card, buttonClass } from "@/components/ui";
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
        <Card title={nav("approvals")}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <dl className="flex flex-wrap gap-8">
              {waiting.map((w) => (
                <div key={w.href} className="flex flex-col">
                  <dt className="text-sm text-ink-muted">{w.label}</dt>
                  <dd><Link href={w.href} className="font-mono text-[30px] font-bold text-heading hover:underline">{w.count}</Link></dd>
                </div>
              ))}
            </dl>
            <Link href="/approvals" className={buttonClass("primary")}>
              <Stamp size={16} aria-hidden />
              {t("openQueue")}
            </Link>
          </div>
        </Card>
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
