import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import Link from "next/link";

import { ChevronLeft } from "lucide-react";
import { Alert, Card, PageHead } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";

type Template = { key: string; name: string; isCustomized: boolean; updatedAt: string };

// The emails the system sends, in the request's language. The wording is editable; the placeholders and the button
// link are fixed by the system, which is why the editor shows them instead of letting anyone retype them.
export default async function EmailTemplatesPage() {
  const me = await currentUser();
  if (!me.permissions.includes("settings.manage")) notFound();
  const t = await getTranslations("settings");
  const result = await backendGet<Template[]>("notifications/templates");

  return (
    <div className="flex flex-col gap-6">
      <PageHead title={t("templates.title")} subtitle={t("templates.subtitle")} />
      {result.success && result.data ? (
        <Card>
          {result.data.map((template) => (
            <div key={template.key} className="list-row">
              <div>
                <div style={{ fontWeight: 600 }}>{template.name}</div>
                <div className="small muted">{template.isCustomized ? t("templates.customized") : t("templates.standard")}</div>
              </div>
              <Link href={`/settings/templates/${encodeURIComponent(template.key)}`} className="card-link">
                {t("templates.open")}
                <ChevronLeft className="ai-icon ltr:-scale-x-100" aria-hidden />
              </Link>
            </div>
          ))}
        </Card>
      ) : (
        <Alert>{t("loadFailed")}</Alert>
      )}
    </div>
  );
}
