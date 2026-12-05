import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Card, PageHead } from "@/components/ui";
import { currentUser } from "@/lib/server/current-user";
import { FacilityForm } from "../facility-form";

export default async function NewFacilityPage() {
  const me = await currentUser();
  if (!me.permissions.includes("facilities.manage")) notFound();

  const [t, nav] = await Promise.all([getTranslations("facility"), getTranslations("nav")]);
  return (
    <div className="flex flex-col gap-6">
      <PageHead title={t("newTitle")} subtitle={t("newSubtitle")} />
      <Card title={nav("facilities")}>
        <FacilityForm />
      </Card>
    </div>
  );
}
