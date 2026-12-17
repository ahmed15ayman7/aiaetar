import { X } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { filterHref } from "@/lib/format";

// The filters in force as removable chips, each taking only itself off, and one link that takes them all off.
export async function ActiveFilters({ path, filters, items }: { path: string; filters: Record<string, string | undefined>; items: { param: string; label: string; value: string }[] }) {
  const t = await getTranslations("register");
  const active = items.filter((i) => i.value);
  if (active.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2" aria-label={t("activeFilters")} role="group">
      {active.map((i) => (
        <Link
          key={i.param}
          href={filterHref(path, filters, { [i.param]: undefined })}
          aria-label={t("removeFilter", { filter: `${i.label}: ${i.value}` })}
          className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-surface-sunken px-3 py-1 text-[13px] text-ink hover:border-accent"
        >
          <span className="text-ink-muted">{i.label}:</span> {i.value}
          <X size={12} aria-hidden />
        </Link>
      ))}
      <Link href={path} className="text-sm font-semibold text-accent-ink hover:underline">{t("clearAll")}</Link>
    </div>
  );
}
