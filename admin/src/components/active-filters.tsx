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
    <div className="ai-chips" aria-label={t("activeFilters")} role="group">
      {active.map((i) => (
        <Link
          key={i.param}
          href={filterHref(path, filters, { [i.param]: undefined })}
          aria-label={t("removeFilter", { filter: `${i.label}: ${i.value}` })}
          className="ai-chip"
        >
          {i.label}: {i.value}
          <X className="ai-icon" aria-hidden />
        </Link>
      ))}
      <Link href={path} className="ai-link-btn">{t("clearAll")}</Link>
    </div>
  );
}
