import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { PageHead } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { IssueForm, type IssueTemplate } from "./issue-form";

// Issue one document (prototype "issue"): it is saved as a draft and, once eligibility is confirmed, sent for approval.
export default async function IssuePage() {
  const me = await currentUser();
  if (!me.permissions.includes("certificates.draft")) notFound();

  const [t, nav, templates] = await Promise.all([
    getTranslations("issue"),
    getTranslations("nav"),
    backendGet<(IssueTemplate & { isActive: boolean; holderKind: string })[]>("certificates/templates"),
  ]);

  return (
    <>
      <PageHead title={t("title")} sub={t("subtitle")} crumbs={[[nav("home"), "/"], [nav("certificates"), "/certificates"], [t("title")]]} />
      {/* Facility holders come with the Facilities module (R1b). */}
      <IssueForm templates={(templates.data ?? []).filter((x) => x.isActive && x.holderKind !== "Facility")} />
    </>
  );
}
