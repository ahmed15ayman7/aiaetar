import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Card, PageHead } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { NewAssessment } from "./new-assessment";

type Page = { items: { id: string; name: string }[] };

export default async function NewAssessmentPage() {
  const me = await currentUser();
  if (!me.permissions.includes("quality.manage")) notFound();
  const [t, nav, facilities] = await Promise.all([getTranslations("assessments"), getTranslations("nav"), backendGet<Page>("facilities?isActive=true&pageSize=100")]);
  return (
    <>
      <PageHead title={t("new")} sub={t("newSub")} crumbs={[[nav("departmentQuality"), "/departments/quality"], [nav("assessments"), "/assessments"], [t("new")]]} />
      <Card>
        <NewAssessment facilities={facilities.data?.items ?? []} auditor={me.fullName} today={new Date().toISOString().slice(0, 10)} />
      </Card>
    </>
  );
}
