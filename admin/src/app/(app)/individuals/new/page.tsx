import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { PageHead } from "@/components/ui";
import { currentUser } from "@/lib/server/current-user";
import { PersonForm } from "../person-form";

export default async function NewPersonPage() {
  const me = await currentUser();
  if (!me.permissions.includes("people.manage")) notFound();
  const [t, nav] = await Promise.all([getTranslations("people"), getTranslations("nav")]);
  return (
    <>
      <PageHead title={t("add")} sub={t("newSubtitle")} crumbs={[[nav("home"), "/"], [nav("individuals"), "/individuals"], [t("add")]]} />
      <PersonForm />
    </>
  );
}
