import { getTranslations } from "next-intl/server";

import { AuthCard } from "@/components/auth-card";
import { PasswordForm } from "@/components/password-form";
import { titled } from "@/lib/metadata";

export const generateMetadata = titled("auth", "setPasswordTitle");

// From the invitation email (?user=…&token=…): a new account chooses its first password.
export default async function SetPasswordPage({ searchParams }: { searchParams: Promise<{ user?: string; token?: string }> }) {
  const t = await getTranslations("auth");
  const { user, token } = await searchParams;
  return (
    <AuthCard title={t("setPasswordTitle")}>
      <PasswordForm userId={user} token={token} />
    </AuthCard>
  );
}
