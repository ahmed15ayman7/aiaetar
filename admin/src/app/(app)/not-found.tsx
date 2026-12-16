import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { Card, buttonClass } from "@/components/ui";

// The prototype's "NoAccess" card, for a page outside the role or a record that isn't there.
export default async function NotFound() {
  const t = await getTranslations("notFound");
  const nav = await getTranslations("nav");
  return (
    <Card title={t("title")}>
      <p className="muted" style={{ margin: 0 }}>{t("body")}</p>
      <div className="panel-actions">
        <Link href="/" className={buttonClass("navy", "md")}>{nav("home")}</Link>
      </div>
    </Card>
  );
}
