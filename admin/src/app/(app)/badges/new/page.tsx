import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Card, PageHead } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { BadgeForm } from "../badge-form";

type Page = { items: { id: string; name: string }[] };

export default async function NewBadgePage() {
  const me = await currentUser();
  if (!me.permissions.includes("badges.draft")) notFound();

  const [t, facilities] = await Promise.all([
    getTranslations("badge"),
    backendGet<Page>("facilities?isActive=true&pageSize=100"),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <PageHead title={t("newTitle")} subtitle={t("newSubtitle")} />
      <Card title={t("newTitle")}>
        <BadgeForm facilities={facilities.data?.items ?? []} />
      </Card>
    </div>
  );
}
