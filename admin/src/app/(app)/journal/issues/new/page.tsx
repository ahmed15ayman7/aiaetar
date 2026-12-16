import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Card, PageHead } from "@/components/ui";
import { currentUser } from "@/lib/server/current-user";
import { IssueForm } from "../issue-form";

export default async function NewIssuePage() {
  const me = await currentUser();
  if (!me.permissions.includes("magazine.edit")) notFound();
  const t = await getTranslations("journal.issueForm");

  return (
    <div className="flex flex-col gap-6">
      <PageHead title={t("newTitle")} subtitle={t("newSubtitle")} />
      <Card title={t("newTitle")}>
        <IssueForm />
      </Card>
    </div>
  );
}
