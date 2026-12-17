import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import Link from "next/link";

import { Alert, PageHead } from "@/components/ui";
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
      <Link
        href="/settings/templates"
        className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-surface p-4 shadow-card transition hover:bg-surface-raised"
      >
        <span className="flex flex-col gap-1">
          <span className="text-[15px] font-semibold text-ink">{t("templates.title")}</span>
          <span className="text-[13px] text-ink-muted">{t("templates.subtitle")}</span>
        </span>
        <span className="text-[13px] text-accent-ink">{t("templates.open")}</span>
      </Link>
      <Link
        href="/settings/messages"
        className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-surface p-4 shadow-card transition hover:bg-surface-raised"
      >
        <span className="flex flex-col gap-1">
          <span className="text-[15px] font-semibold text-ink">{t("messages.title")}</span>
          <span className="text-[13px] text-ink-muted">{t("messages.subtitle")}</span>
        </span>
        <span className="text-[13px] text-accent-ink">{t("messages.open")}</span>
      </Link>
      <Link
        href="/settings/integrations"
        className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-surface p-4 shadow-card transition hover:bg-surface-raised"
      >
        <span className="flex flex-col gap-1">
          <span className="text-[15px] font-semibold text-ink">{t("integrations.title")}</span>
          <span className="text-[13px] text-ink-muted">{t("integrations.subtitle")}</span>
        </span>
        <span className="text-[13px] text-accent-ink">{t("integrations.title")}</span>
      </Link>
      <Link
        href="/settings/emails"
        className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-surface p-4 shadow-card transition hover:bg-surface-raised"
      >
        <span className="flex flex-col gap-1">
          <span className="text-[15px] font-semibold text-ink">{t("emails.title")}</span>
          <span className="text-[13px] text-ink-muted">{t("emails.subtitle")}</span>
        </span>
        <span className="text-[13px] text-accent-ink">{t("emails.open")}</span>
      </Link>
    </div>
  );
}
