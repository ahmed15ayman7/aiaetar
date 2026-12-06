import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Alert, PageHead } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";

import { TemplateEditor, type EmailTemplate } from "./template-editor";

export default async function EmailTemplatePage({ params }: { params: Promise<{ key: string }> }) {
  const me = await currentUser();
  if (!me.permissions.includes("settings.manage")) notFound();
  const [{ key }, t] = await Promise.all([params, getTranslations("settings")]);
  const result = await backendGet<EmailTemplate>(`notifications/templates/${encodeURIComponent(key)}`);

  return (
    <div className="flex flex-col gap-6">
      <PageHead title={result.data?.name ?? t("templates.title")} subtitle={t("templates.editorSubtitle")} />
      {result.success && result.data ? <TemplateEditor template={result.data} /> : <Alert>{t("loadFailed")}</Alert>}
    </div>
  );
}
