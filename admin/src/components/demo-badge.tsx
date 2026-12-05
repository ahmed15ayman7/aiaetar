"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

// The screens that still render the sample file (lib/demo.ts). The shell badge shows on these and nowhere else, so a
// real screen is never labelled as sample data. Add a route here only when it renders sample rows.
const DEMO_ROUTES = ["/payments", "/expenses", "/library", "/reports", "/settings"];

export function DemoBadge() {
  const t = useTranslations("demo");
  const path = usePathname() ?? "";
  if (!DEMO_ROUTES.some((r) => path === r || path.startsWith(`${r}/`))) return null;
  return (
    <span className="rounded-full border border-dashed border-line-strong px-2 py-0.5 text-[11px] font-semibold text-ink-muted" title={t("badgeTitle")}>
      {t("badge")}
    </span>
  );
}
