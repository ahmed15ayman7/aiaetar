import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import Link from "next/link";

import { Alert, PageHead } from "@/components/ui";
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
        <ul className="grid gap-3">
          {result.data.map((template) => (
            <li key={template.key}>
              <Link
                href={`/settings/templates/${encodeURIComponent(template.key)}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-surface p-4 shadow-card transition hover:bg-surface-raised"
              >
                <span className="text-[15px] font-semibold text-ink">{template.name}</span>
                <span className={`text-[13px] ${template.isCustomized ? "text-accent-ink" : "text-ink-muted"}`}>
                  {template.isCustomized ? t("templates.customized") : t("templates.standard")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Alert>{t("loadFailed")}</Alert>
      )}
    </div>
  );
}
