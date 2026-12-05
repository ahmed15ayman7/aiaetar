import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { DemoNote } from "@/components/demo-note";
import { Card, PageHead, buttonClass } from "@/components/ui";
import { currentUser } from "@/lib/server/current-user";

// The walkthrough's settings screen: grouped forms. Saving needs the settings endpoint, which does not exist
// yet, so the fields show the institute's current values as sample data and the save button is disabled.
export default async function SettingsPage() {
  const me = await currentUser();
  if (!me.permissions.includes("users.manage")) notFound();
  const t = await getTranslations("settings");
  const field = "h-11 rounded-md border border-line-strong bg-field px-3 text-[15px] text-ink";

  return (
    <div className="flex flex-col gap-6">
      <PageHead title={t("title")} subtitle={t("subtitle")} />
      <DemoNote />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={t("identity")}>
          <div className="grid gap-4">
            <label className="grid gap-1 text-sm text-ink-muted">
              {t("orgName")}
              <input defaultValue="المعهد العربي الأوروبي للتدريب والاستشارات" className={field} />
            </label>
            <label className="grid gap-1 text-sm text-ink-muted">
              {t("orgNameEn")}
              <input defaultValue="AIAETAR" dir="ltr" className={field} />
            </label>
            <label className="grid gap-1 text-sm text-ink-muted">
              {t("contactEmail")}
              <input defaultValue="info@aiaetar.com" dir="ltr" className={field} />
            </label>
          </div>
        </Card>
        <Card title={t("defaults")}>
          <div className="grid gap-4">
            <label className="grid gap-1 text-sm text-ink-muted">
              {t("verifyBase")}
              <input defaultValue="https://aiaetar.com/ar/verify" dir="ltr" className={field} />
            </label>
            <label className="grid gap-1 text-sm text-ink-muted">
              {t("sessionMinutes")}
              <input defaultValue="480" dir="ltr" className={field} />
            </label>
            <p className="text-sm text-ink-muted">{t("savePending")}</p>
            <button type="button" disabled className={`${buttonClass("primary")} opacity-50`}>{t("save")}</button>
          </div>
        </Card>
      </div>
    </div>
  );
}
