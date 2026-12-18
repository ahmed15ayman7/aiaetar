import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import Link from "next/link";

import { ChevronLeft } from "lucide-react";

import { Alert, Card, PageHead } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";

import { SettingsForm, type SystemSettings } from "./settings-form";

// The institute's own settings, read from and saved to /api/v1/settings (settings.manage). No sample data: when the
// table has no row yet the API answers with the deployment's environment values and the screen says so.
export default async function SettingsPage() {
  const me = await currentUser();
  if (!me.permissions.includes("settings.manage")) notFound();
  const t = await getTranslations("settings");
  const result = await backendGet<SystemSettings>("settings");

  return (
    <div className="flex flex-col gap-6">
      <PageHead title={t("title")} subtitle={t("subtitle")} />
      {result.success && result.data ? <SettingsForm settings={result.data} /> : <Alert>{t("loadFailed")}</Alert>}
      <Card>
        {(["security", "templates", "messages", "integrations", "emails"] as const).map((key) => (
          <div key={key} className="list-row">
            <div>
              <div style={{ fontWeight: 600 }}>{t(`${key}.title`)}</div>
              <div className="small muted">{t(`${key}.subtitle`)}</div>
            </div>
            <Link href={key === "security" ? "/passkeys" : `/settings/${key}`} className="card-link">
              {t(key === "integrations" ? "integrations.title" : `${key}.open`)}
              <ChevronLeft className="ai-icon ltr:-scale-x-100" aria-hidden />
            </Link>
          </div>
        ))}
      </Card>
    </div>
  );
}
