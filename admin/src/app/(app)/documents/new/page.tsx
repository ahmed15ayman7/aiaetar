import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Card, PageHead } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { DocumentForm } from "../document-form";

type Enrollments = { items: { id: string; personName: string; cohortCode: string; programTitle: string }[] };
type Facilities = { items: { id: string; name: string }[] };

export default async function NewDocumentPage() {
  const me = await currentUser();
  if (!me.permissions.includes("documents.draft")) notFound();

  const [t, enrollments, facilities] = await Promise.all([
    getTranslations("document"),
    backendGet<Enrollments>("enrollments?status=Completed&pageSize=100"),
    backendGet<Facilities>("facilities?isActive=true&pageSize=100"),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <PageHead title={t("newTitle")} subtitle={t("newSubtitle")} />
      <Card title={t("newTitle")}>
        <DocumentForm enrollments={enrollments.data?.items ?? []} facilities={facilities.data?.items ?? []} />
      </Card>
    </div>
  );
}
