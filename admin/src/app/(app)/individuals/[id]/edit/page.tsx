import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { PageHead } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { PersonForm, type Person } from "./person-edit-form";

// Editing needs the full ID number and phone, so it needs people.view-sensitive as well as people.manage.
export default async function EditPersonPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await currentUser();
  if (!me.permissions.includes("people.manage") || !me.permissions.includes("people.view-sensitive")) notFound();
  const { id } = await params;
  const [t, nav, result] = await Promise.all([getTranslations("people"), getTranslations("nav"), backendGet<Person & { displayName: string }>(`people/${id}`)]);
  if (!result.success || !result.data) notFound();
  const p = result.data;
  return (
    <>
      <PageHead title={t("editTitle")} sub={t("revealNotice")} crumbs={[[nav("home"), "/"], [nav("individuals"), "/individuals"], [p.displayName, `/individuals/${id}`], [t("editTitle")]]} />
      <PersonForm person={p} />
    </>
  );
}
