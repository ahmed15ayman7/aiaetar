import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { currentUser } from "@/lib/server/current-user";
import { backendGet } from "@/lib/server/backend";
import { BulkIssue, type CohortOption, type TemplateOption } from "./bulk-issue";

type Page<T> = { items: T[] };

// Bulk issue from Excel (prototype "bulk"): upload, check every row, confirm, follow the issuing live.
export default async function BulkIssuePage() {
  const me = await currentUser();
  if (!me.permissions.includes("certificates.draft")) notFound();

  const [t, cohorts, templates] = await Promise.all([
    getTranslations("bulkIssue"),
    backendGet<Page<CohortOption>>("cohorts?pageSize=100"),
    backendGet<(TemplateOption & { isActive: boolean; holderKind: string; requiresEnrollment: boolean })[]>("certificates/templates"),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-[30px] font-bold leading-[42px] text-heading">{t("title")}</h1>
        <p className="text-sm text-ink-muted">{t("subtitle")}</p>
      </div>
      <BulkIssue
        cohorts={cohorts.data?.items ?? []}
        // Only templates a cohort's trainees can hold: active, for a person, tied to a registration.
        templates={(templates.data ?? []).filter((x) => x.isActive && x.holderKind === "Person" && x.requiresEnrollment)}
      />
    </div>
  );
}
