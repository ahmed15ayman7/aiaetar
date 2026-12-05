import { Bell } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { backendGet } from "@/lib/server/backend";

type Count = { totalItems: number };

// What needs this person's attention right now, counted from the live registers: certificates and documents waiting
// for their approval, and emails that gave up sending. The backend keeps no separate notification feed, so nothing
// is listed that a register does not hold. Each row links to the list it counts.
export async function NotificationsMenu({ permissions, approvals }: { permissions: string[]; approvals: number }) {
  const t = await getTranslations("notifications");
  const [documents, emails] = await Promise.all([
    permissions.includes("documents.approve") ? backendGet<Count>("documents?status=PendingApproval&pageSize=1") : null,
    permissions.includes("audit.view") ? backendGet<Count>("notifications/emails?status=Failed&pageSize=1") : null,
  ]);
  const items = [
    { href: "/approvals", label: t("certificates"), n: approvals },
    { href: "/documents?status=PendingApproval", label: t("documents"), n: documents?.data?.totalItems ?? 0 },
    { href: "/audit", label: t("emails"), n: emails?.data?.totalItems ?? 0 },
  ].filter((x) => x.n > 0);
  const total = items.reduce((sum, x) => sum + x.n, 0);

  return (
    <details className="relative">
      <summary
        aria-label={total ? t("labelCount", { n: total }) : t("label")}
        className="relative flex size-9 cursor-pointer list-none items-center justify-center rounded-sm text-ink-muted hover:bg-surface-sunken hover:text-ink [&::-webkit-details-marker]:hidden"
      >
        <Bell size={18} aria-hidden />
        {total ? <span className="absolute -top-0.5 -end-0.5 min-w-4 rounded-full bg-accent px-1 text-center text-[10px] font-bold leading-4 text-on-accent">{total > 99 ? "99+" : total}</span> : null}
      </summary>
      <div role="region" aria-label={t("label")} className="absolute end-0 top-11 z-30 w-72 rounded-lg border border-line bg-surface p-3 shadow-card">
        <p className="mb-2 text-sm font-bold text-heading">{t("title")}</p>
        {items.length === 0 ? (
          <p className="text-sm text-ink-muted">{t("none")}</p>
        ) : (
          <ul className="flex flex-col">
            {items.map((x) => (
              <li key={x.href}>
                <Link href={x.href} className="flex items-center justify-between gap-3 rounded-sm px-2 py-2 text-sm text-ink hover:bg-surface-sunken">
                  <span>{x.label}</span>
                  <span className="font-mono font-semibold text-accent-ink">{x.n}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}
