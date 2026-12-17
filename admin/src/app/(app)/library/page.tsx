import { FileText } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import { Card, PageHead } from "@/components/ui";
import { day } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { DeleteButton } from "@/components/delete-button";
import { LibraryEditor } from "./library-editor";

type Item = {
  id: string;
  title: string;
  titleAr?: string | null;
  kind: "Guide" | "Policy" | "Form" | "Report";
  summary?: string | null;
  fileId: string;
  pageCount?: number | null;
  updatedAt: string;
};

type Page = { items: Item[]; totalItems: number };

// The institute's own documents, read from the library API. The reader shows the document itself through the file
// proxy, so what is on screen is the file that was uploaded, not a description of it.
export default async function LibraryPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await currentUser();
  if (!me.permissions.includes("quality.view")) notFound();
  const [t, locale, params] = await Promise.all([getTranslations("library"), getLocale(), searchParams]);
  const list = await backendGet<Page>("library?pageSize=60");
  const items = list.success ? list.data?.items ?? [] : [];
  const selected = items.find((x) => x.id === params.doc) ?? null;
  const canManage = me.permissions.includes("quality.manage");
  const title = (x: Item) => (locale === "ar" && x.titleAr ? x.titleAr : x.title);

  return (
    <div className="flex flex-col gap-6">
      <PageHead title={t("title")} subtitle={t("subtitle")} actions={canManage ? <LibraryEditor /> : null} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <Card title={t("grid")} extra={<span className="text-sm text-ink-muted">{t("count", { count: list.data?.totalItems ?? 0 })}</span>}>
          {!list.success ? (
            <p role="alert" className="text-ink-muted">{t("loadFailed")}</p>
          ) : items.length === 0 ? (
            <p className="text-ink-muted">{t("empty")}</p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {items.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/library?doc=${item.id}`}
                    className={`flex h-full flex-col gap-2 rounded-lg border p-4 transition-colors ${selected?.id === item.id ? "border-accent bg-gold-pale" : "border-line bg-surface-sunken hover:bg-gold-pale"}`}
                  >
                    <FileText size={18} aria-hidden className="text-accent-ink" />
                    <p className="font-semibold text-ink">{title(item)}</p>
                    <p className="mt-auto text-xs text-ink-muted">
                      {t(`kinds.${item.kind}`)}
                      {item.pageCount ? <> · {t("pages", { count: item.pageCount })}</> : null} · <span className="font-mono">{day(item.updatedAt)}</span>
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card
          title={selected ? title(selected) : t("reader")}
          extra={selected && canManage ? <span className="ai-row" style={{ marginInlineStart: "auto" }}><LibraryEditor item={selected} /><DeleteButton path={`library/${selected.id}`} back="/library" size="sm" /></span> : null}
        >
          {selected ? (
            <div className="flex flex-col gap-3">
              <iframe
                src={`/api/backend/files/${selected.fileId}`}
                title={title(selected)}
                className="h-[30rem] w-full rounded-lg border border-line bg-surface-sunken"
              />
              <a href={`/api/backend/files/${selected.fileId}`} target="_blank" rel="noreferrer" className="text-sm text-accent-ink hover:underline">
                {t("openInTab")}
              </a>
            </div>
          ) : (
            <div className="grid min-h-[22rem] place-items-center rounded-lg border border-dashed border-line-strong bg-surface-sunken p-6 text-center text-sm text-ink-muted">
              <div>
                <FileText size={28} aria-hidden className="mx-auto mb-3 text-ink-muted" />
                <p>{t("readerEmpty")}</p>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
