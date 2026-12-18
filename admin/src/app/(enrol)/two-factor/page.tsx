import { getTranslations } from "next-intl/server";

import { AuthCard } from "@/components/auth-card";
import { currentUser } from "@/lib/server/current-user";

import { TwoFactorSetup } from "./two-factor-setup";
import { titled } from "@/lib/metadata";

export const generateMetadata = titled("twoFactor", "title");

// Outside the dashboard layout on purpose: a session that must enrol can do nothing else until it has.
export default async function TwoFactorPage() {
  const me = await currentUser();
  const t = await getTranslations("twoFactor");
  return (
    <AuthCard title={t("title")} sub={me.twoFactorRequired && !me.twoFactorEnabled ? t("required") : undefined}>
      <TwoFactorSetup />
    </AuthCard>
  );
}
