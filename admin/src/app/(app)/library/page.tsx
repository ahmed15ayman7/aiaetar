import { FileText } from "lucide-react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { DemoNote } from "@/components/demo-note";
import { Card, PageHead } from "@/components/ui";
import { libraryItems } from "@/lib/demo";
import { day } from "@/lib/format";
import { currentUser } from "@/lib/server/current-user";

// The walkthrough's library: a grid of the institute's documents with a reader beside it. The files themselves
// live in the backend's file store, which has no listing endpoint yet, so the grid is sample data.
export default async function LibraryPage() {
  const me = await currentUser();
  if (!me.permissions.includes("quality.view") && !me.permissions.includes("audit.view")) notFound();
  const t = await getTranslations("library");

  return (
    <div className="flex flex-col gap-6">
      <PageHead title={t("title")} subtitle={t("subtitle")} />
      <DemoNote />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <Card title={t("grid")}>
          <ul className="grid gap-3 sm:grid-cols-2">
            {libraryItems.map((item) => (
              <li key={item.id}>
                <div className="flex h-full flex-col gap-2 rounded-lg border border-line bg-surface-sunken p-4">
                  <FileText size={18} aria-hidden className="text-accent-ink" />
                  <p className="font-semibold text-ink">{item.title}</p>
                  <p className="mt-auto text-xs text-ink-muted">
                    {t(`kinds.${item.kind}`)} · {t("pages", { count: item.pages })} · <span className="font-mono">{day(item.updatedAt)}</span>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
        <Card title={t("reader")}>
          <div className="grid min-h-[22rem] place-items-center rounded-lg border border-dashed border-line-strong bg-surface-sunken p-6 text-center text-sm text-ink-muted">
            <div>
              <FileText size={28} aria-hidden className="mx-auto mb-3 text-ink-muted" />
              <p>{t("readerEmpty")}</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
