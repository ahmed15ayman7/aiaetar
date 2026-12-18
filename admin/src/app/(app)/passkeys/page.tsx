import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { PageHead, buttonClass } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { PasskeyList, type Passkey } from "./passkey-list";
import { TwoFactorReset } from "./two-factor-reset";

// The signed-in person's own sign-in security: passkeys (add, see, remove) and the authenticator app (move it to a
// new phone). Every account has this page; it needs no permission.
export default async function PasskeysPage() {
  const [t, list, me] = await Promise.all([getTranslations("passkeys"), backendGet<Passkey[]>("auth/passkeys"), currentUser()]);
  return (
    <div className="flex flex-col gap-6">
      <PageHead title={t("title")} subtitle={t("subtitle")} />
      <PasskeyList initial={list.data ?? []} />
      <section className="ai-card flex flex-col gap-4 p-5">
        <div>
          <b className="block">{t("twoFactor")}</b>
          <small className="text-ink-muted">{me.twoFactorEnabled ? t("twoFactorOn") : t("twoFactorOff")}</small>
        </div>
        {me.twoFactorEnabled ? <TwoFactorReset /> : <div><Link href="/two-factor" className={buttonClass("primary")}>{t("twoFactorSetup")}</Link></div>}
      </section>
    </div>
  );
}
