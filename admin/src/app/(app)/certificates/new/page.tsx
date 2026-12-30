import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { PageHead } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { IssueForm, type FacilityOption, type IssueTemplate } from "./issue-form";

// Issue one document (prototype "issue"): it is saved as a draft and, once eligibility is confirmed, sent for approval.
export default async function IssuePage() {
  const me = await currentUser();
  if (!me.permissions.includes("certificates.draft")) notFound();

  const [t, nav, templates, facilities] = await Promise.all([
    getTranslations("issue"),
    getTranslations("nav"),
    backendGet<(IssueTemplate & { isActive: boolean })[]>("certificates/templates"),
    me.permissions.includes("facilities.view")
      ? backendGet<{ items: FacilityOption[] }>("facilities?isActive=true&pageSize=100")
      : Promise.resolve({ data: null }),
  ]);

  return (
    <>
      <PageHead title={t("title")} sub={t("subtitle")} crumbs={[[nav("home"), "/"], [nav("certificates"), "/certificates"], [t("title")]]} />
      <IssueForm
        templates={(templates.data ?? []).filter((x) => x.isActive && (x.holderKind !== "Facility" || facilities.data))}
        facilities={facilities.data?.items ?? []}
      />
    </>
  );
}
