import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { PageHead } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { ProgramForm, type Program } from "../../program-form";

export default async function EditProgramPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await currentUser();
  if (!me.permissions.includes("programs.manage")) notFound();
  const { id } = await params;
  const [t, nav, result] = await Promise.all([getTranslations("programs"), getTranslations("nav"), backendGet<Program & { displayTitle: string }>(`programs/${id}`)]);
  if (!result.success || !result.data) notFound();
  return (
    <>
      <PageHead title={t("editTitle")} crumbs={[[nav("home"), "/"], [nav("programs"), "/programs"], [result.data.displayTitle, `/programs/${id}`], [t("editTitle")]]} />
      <ProgramForm program={result.data} />
    </>
  );
}
