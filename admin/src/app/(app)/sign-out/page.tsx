import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui";

import { SignOutButton } from "./sign-out-button";

export default async function SignOutPage() {
  const t = await getTranslations("auth");
  return (
    <div className="mx-auto max-w-md">
      <Card title={t("signOutTitle")}>
        <p className="mb-6 text-ink-muted">{t("signOutHint")}</p>
        <SignOutButton />
      </Card>
    </div>
  );
}
