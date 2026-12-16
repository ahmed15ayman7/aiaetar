import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { currentUser } from "@/lib/server/current-user";
import { PageHead } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { BulkIssue, type CohortOption, type TemplateOption } from "./bulk-issue";

type Page<T> = { items: T[] };

// Bulk issue from Excel (prototype "bulk"): upload, check every row, confirm, follow the issuing live.
export default async function BulkIssuePage() {
  const me = await currentUser();
  if (!me.permissions.includes("certificates.draft")) notFound();

  const [t, nav, cohorts, templates] = await Promise.all([
    getTranslations("bulkIssue"),
    getTranslations("nav"),
    backendGet<Page<CohortOption>>("cohorts?pageSize=100"),
    backendGet<(TemplateOption & { isActive: boolean; holderKind: string; requiresEnrollment: boolean })[]>("certificates/templates"),
  ]);

  return (
    <>
      <PageHead title={t("title")} sub={t("subtitle")} crumbs={[[nav("home"), "/"], [nav("certificates"), "/certificates"], [t("title")]]} />
      <BulkIssue
        cohorts={cohorts.data?.items ?? []}
        // Only templates a cohort's trainees can hold: active, for a person, tied to a registration.
        templates={(templates.data ?? []).filter((x) => x.isActive && x.holderKind === "Person" && x.requiresEnrollment)}
      />
    </>
  );
}
