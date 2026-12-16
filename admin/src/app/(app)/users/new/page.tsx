import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Card, PageHead } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { UserForm, type Catalog } from "../user-form";

export default async function NewUserPage() {
  const me = await currentUser();
  if (!me.permissions.includes("users.manage")) notFound();
  const [t, nav, catalog] = await Promise.all([getTranslations("users"), getTranslations("nav"), backendGet<Catalog>("permissions")]);
  return (
    <>
      <PageHead title={t("add")} sub={t("newSubtitle")} crumbs={[[nav("home"), "/"], [nav("users"), "/users"], [t("add")]]} />
      <Card title={t("details")}>
        <UserForm roles={catalog.data?.roles ?? []} />
      </Card>
    </>
  );
}
