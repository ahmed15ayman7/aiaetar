import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Card, PageHead } from "@/components/ui";
import { currentUser } from "@/lib/server/current-user";
import { PersonForm } from "../person-form";

export default async function NewPersonPage() {
  const me = await currentUser();
  if (!me.permissions.includes("people.manage")) notFound();

  const [t, nav] = await Promise.all([getTranslations("individuals"), getTranslations("nav")]);
  return (
    <div className="flex flex-col gap-6">
      <PageHead title={t("newTitle")} subtitle={t("newSubtitle")} />
      <Card title={nav("individuals")}>
        <PersonForm />
      </Card>
    </div>
  );
}
