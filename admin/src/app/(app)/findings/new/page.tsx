import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Card, PageHead } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { NewFinding } from "./new-finding";

type Page = { items: { id: string; name: string }[] };

export default async function NewFindingPage() {
  const me = await currentUser();
  if (!me.permissions.includes("quality.manage")) notFound();
  const [t, nav, facilities] = await Promise.all([getTranslations("findings"), getTranslations("nav"), backendGet<Page>("facilities?isActive=true&pageSize=100")]);
  return (
    <>
      <PageHead title={t("new")} sub={t("newSub")} crumbs={[[nav("departmentQuality"), "/departments/quality"], [nav("findings"), "/findings"], [t("new")]]} />
      <Card><NewFinding facilities={facilities.data?.items ?? []} /></Card>
    </>
  );
}
