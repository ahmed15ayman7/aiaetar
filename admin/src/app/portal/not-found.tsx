import { getTranslations } from "next-intl/server";

import { LinkBtn } from "@/components/portal/kit";

export default async function PortalNotFound() {
  const t = await getTranslations("portal.missing");
  return (
    <main>
      <h1>{t("title")}</h1>
      <p>{t("sub")}</p>
      <div className="fp-row"><LinkBtn href="/portal" k="fp-p">{t("back")}</LinkBtn></div>
    </main>
  );
}
