import { getTranslations } from "next-intl/server";

import { AuthCard } from "@/components/auth-card";
import { RequestForm } from "@/components/request-form";
import { titled } from "@/lib/metadata";

export const generateMetadata = titled("auth", "forgotTitle");

export default async function ForgotPasswordPage() {
  const t = await getTranslations("auth");
  return (
    <AuthCard title={t("forgotTitle")}>
      <RequestForm path="auth/forgot-password" hint={t("forgotHint")} submitLabel={t("sendLink")} fields={[{ name: "email", type: "email", label: t("email") }]} />
    </AuthCard>
  );
}
