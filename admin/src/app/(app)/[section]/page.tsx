import { Upload } from "lucide-react";
import Link from "next/link";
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
  const bulk = await getTranslations("bulkIssue");
  return (
    <Card title={nav(section)}>
      <p className="text-ink-muted">{t("comingNext")}</p>
      {section === "certificates" && me.permissions.includes("certificates.draft") ? (
        <Link href="/certificates/bulk" className="mt-4 inline-flex h-11 items-center gap-2 rounded-lg border border-line-strong px-5 text-sm font-semibold text-ink hover:bg-surface-sunken">
          <Upload size={16} aria-hidden />
          {bulk("open")}
        </Link>
      ) : null}
    </Card>
  );
}
