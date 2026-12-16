import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { PageHead } from "@/components/ui";
import { currentUser } from "@/lib/server/current-user";
import { ProgramForm } from "../program-form";

export default async function NewProgramPage() {
  const me = await currentUser();
  if (!me.permissions.includes("programs.manage")) notFound();
  const [t, nav] = await Promise.all([getTranslations("programs"), getTranslations("nav")]);
  return (
    <>
      <PageHead title={t("add")} crumbs={[[nav("home"), "/"], [nav("programs"), "/programs"], [t("add")]]} />
      <ProgramForm />
    </>
  );
}
