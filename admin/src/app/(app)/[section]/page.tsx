import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui";
import { visibleSections } from "@/lib/navigation";
import { currentUser } from "@/lib/server/current-user";

// simplification: one placeholder for every section until its screens are built; each section then gets its own
// route folder, which takes precedence over this one.
export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const me = await currentUser();
  if (!visibleSections(me.permissions).some((s) => s.id === section)) notFound();

  const nav = await getTranslations("nav");
  const t = await getTranslations("section");
  return (
    <Card title={nav(section)}>
      <p className="text-ink-muted">{t("comingNext")}</p>
    </Card>
  );
}
