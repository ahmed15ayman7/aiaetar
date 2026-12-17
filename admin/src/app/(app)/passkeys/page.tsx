import { getTranslations } from "next-intl/server";

import { PageHead } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { PasskeyList, type Passkey } from "./passkey-list";

// The signed-in person's own passkeys: add one (this phone or computer), see them, remove one. Every account has
// this page; it needs no permission.
export default async function PasskeysPage() {
  const [t, list] = await Promise.all([getTranslations("passkeys"), backendGet<Passkey[]>("auth/passkeys")]);
  return (
    <div className="flex flex-col gap-6">
      <PageHead title={t("title")} subtitle={t("subtitle")} />
      <PasskeyList initial={list.data ?? []} />
    </div>
  );
}
