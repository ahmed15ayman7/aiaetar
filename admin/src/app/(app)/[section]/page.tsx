import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Card, PageHead } from "@/components/ui";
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
  const home = await getTranslations("home");
  return (
    <>
      <PageHead title={nav(section)} sub={home(`about.${section}`)} crumbs={[[nav("home"), "/"], [nav(section)]]} />
      <Card>
        <p className="muted" style={{ margin: 0 }}>{t("comingNext")}</p>
      </Card>
    </>
  );
}
