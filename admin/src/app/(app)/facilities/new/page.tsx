import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Card, PageHead } from "@/components/ui";
import { currentUser } from "@/lib/server/current-user";
import { backendGet } from "@/lib/server/backend";
import { FacilityForm, type Holding } from "../facility-form";
import { NewHolding } from "../new-holding";

export default async function NewFacilityPage() {
  const me = await currentUser();
  if (!me.permissions.includes("facilities.manage")) notFound();

  const [t, nav, holdings] = await Promise.all([getTranslations("facility"), getTranslations("nav"), backendGet<Holding[]>("holdings")]);
  return (
    <div className="flex flex-col gap-6">
      <PageHead title={t("newTitle")} subtitle={t("newSubtitle")} />
      <Card title={nav("facilities")} extra={<NewHolding />}>
        <FacilityForm holdings={holdings.data ?? []} />
      </Card>
    </div>
  );
}
