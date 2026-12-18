import { getTranslations } from "next-intl/server";

import { AuthCard } from "@/components/auth-card";
import { Alert } from "@/components/ui";
import { RequestForm } from "@/components/request-form";
import { titled } from "@/lib/metadata";

export const generateMetadata = titled("auth", "notMeTitle");

// From the "this wasn't me" button in a security alert email (?token=…).
export default async function NotMePage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const t = await getTranslations("auth");
  const { token } = await searchParams;
  return (
    <AuthCard title={t("notMeTitle")}>
      {token ? (
        <RequestForm path="auth/not-me" hint={t("notMeHint")} submitLabel={t("notMeConfirm")} hidden={{ token }} />
      ) : (
        <Alert>{t("invalidLink")}</Alert>
      )}
    </AuthCard>
  );
}
