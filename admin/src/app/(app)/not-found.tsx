import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { StatusPage } from "@/components/status-page";
import { buttonClass } from "@/components/ui";

// A page outside the role, or a record that isn't there.
export default async function NotFound({ full }: { full?: boolean }) {
  const t = await getTranslations("notFound");
  const nav = await getTranslations("nav");
  return (
    <StatusPage full={full} title={t("title")} body={t(full ? "bodyFull" : "body")}>
      <Link href="/" className={buttonClass("navy", "md")}>{nav("home")}</Link>
    </StatusPage>
  );
}
