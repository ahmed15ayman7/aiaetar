import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { PageHead } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import type { IssueTemplate } from "../new/issue-form";
import { GroupIssueForm } from "./group-issue-form";

// One certificate each for people chosen from the registry, with the course picked or typed by hand.
export default async function GroupIssuePage() {
  const me = await currentUser();
  if (!me.permissions.includes("certificates.draft")) notFound();

  const [t, nav, templates, programs] = await Promise.all([
    getTranslations("groupIssue"),
    getTranslations("nav"),
    backendGet<(IssueTemplate & { isActive: boolean; holderKind: string })[]>("certificates/templates"),
    // Suggestions only: without people.view the course is typed, and the API still matches it by title.
    me.permissions.includes("people.view")
      ? backendGet<{ items: { id: string; title: string; titleAr?: string | null }[] }>("programs?pageSize=200")
      : Promise.resolve({ data: { items: [] } }),
  ]);

  return (
    <>
      <PageHead title={t("title")} sub={t("subtitle")} crumbs={[[nav("home"), "/"], [nav("certificates"), "/certificates"], [t("title")]]} />
      <GroupIssueForm
        templates={(templates.data ?? []).filter((x) => x.isActive && x.holderKind !== "Facility")}
        courses={(programs.data?.items ?? []).flatMap((p) => [p.title, p.titleAr ?? ""]).filter(Boolean)}
      />
    </>
  );
}
