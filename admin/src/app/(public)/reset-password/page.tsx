import { getTranslations } from "next-intl/server";

import { AuthCard } from "@/components/auth-card";
import { PasswordForm } from "@/components/password-form";
import { titled } from "@/lib/metadata";

export const generateMetadata = titled("auth", "resetPasswordTitle");

// From the password-reset email (?user=…&token=…).
export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ user?: string; token?: string }> }) {
  const t = await getTranslations("auth");
  const { user, token } = await searchParams;
  return (
    <AuthCard title={t("resetPasswordTitle")}>
      <PasswordForm userId={user} token={token} />
    </AuthCard>
  );
}
