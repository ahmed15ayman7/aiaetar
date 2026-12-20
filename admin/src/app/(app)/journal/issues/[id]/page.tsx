import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Card, Detail, PageHead, StatusBadge } from "@/components/ui";
import { dateTime, day } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { IssueForm } from "../issue-form";
import { IssueActions } from "./issue-actions";
import { DeleteButton } from "@/components/delete-button";
import { PromoteButton } from "@/components/promote-button";
import { inTestEnvironment } from "@/lib/server/environment";


type Article = { id: string; slug: string; title: string; author: string; categoryName?: string | null; pageNumber?: number | null; status: string };
type Details = {
  id: string;
  number: number;
  year: number;
  month: number;
  title: string;
  titleAr?: string | null;
  coverTopic?: string | null;
  coverTopicAr?: string | null;
  status: string;
  scheduledAt?: string | null;
  publishedAt?: string | null;
  coverFileId?: string | null;
  pdfFileId?: string | null;
  pageCount: number;
  articleCount: number;
  pages: { pageNumber: number; imageFileId?: string | null; largeImageFileId?: string | null; text?: string | null }[];
  articles: Article[];
};

// One issue: its identity, its articles, and the two ways it goes live (schedule in Cairo time, or publish now).
// A published issue cannot be edited: the archive is complete.
export default async function IssuePage({ params }: { params: Promise<{ id: string }> }) {
  const me = await currentUser();
  if (!me.permissions.includes("magazine.edit")) notFound();
  const canPublish = me.permissions.includes("magazine.publish");

  const { id } = await params;
  const [t, nav, result, inTest] = await Promise.all([
    getTranslations("journal"),
    getTranslations("nav"),
    backendGet<Details>(`magazine/issues/${id}`),
    inTestEnvironment(),
  ]);
  if (!result.success || !result.data) notFound();
  const x = result.data;

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title={x.title}
        subtitle={<span className="font-mono text-[13px]" dir="ltr">{`${x.year}-${String(x.month).padStart(2, "0")} · #${x.number}`}</span>}
        actions={<>{x.status !== "Published" ? <DeleteButton path={`magazine/issues/${x.id}`} back="/journal/issues" /> : null}{canPublish && inTest ? <PromoteButton kind="issues" id={x.id} /> : null}{canPublish ? <IssueActions id={x.id} status={x.status} hasPdf={Boolean(x.pdfFileId)} /> : null}</>}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          <Card title={nav("journal")} extra={<StatusBadge status={x.status} label={t(`status.${x.status}`)} />}>
            <Detail
              items={[
                [t("issue"), `${x.number}`],
                [t("date"), `${x.year}-${String(x.month).padStart(2, "0")}`],
                [t("titleAr"), x.titleAr ? <span dir="rtl">{x.titleAr}</span> : null],
                [t("coverTopic"), x.coverTopic],
                [t("coverTopicAr"), x.coverTopicAr ? <span dir="rtl">{x.coverTopicAr}</span> : null],
                [t("articlesCol"), `${x.articleCount}`],
                [t("pages"), `${x.pageCount}`],
                [t("coverFile"), x.coverFileId ? <a href={`/api/backend/files/${x.coverFileId}`} target="_blank" rel="noreferrer" className="text-accent-ink hover:underline">{t("openFile")}</a> : t("missingFile")],
                [t("pdfFile"), x.pdfFileId ? <a href={`/api/backend/files/${x.pdfFileId}`} target="_blank" rel="noreferrer" className="text-accent-ink hover:underline">{t("openFile")}</a> : t("missingFile")],
                [t("scheduledAt"), x.scheduledAt ? <span className="font-mono">{dateTime(x.scheduledAt)}</span> : null],
                [t("publishedAt"), x.publishedAt ? <span className="font-mono">{dateTime(x.publishedAt)}</span> : null],
              ]}
            />
          </Card>

          <Card title={t("issueArticles")}>
            {x.articles.length === 0 ? (
              <p className="text-ink-muted">{t("noArticles")}</p>
            ) : (
              <div className="ai-table ai-table-scroll">
                <table>
                  <thead>
                    <tr>
                      {[t("titleCol"), t("author"), t("category"), t("pageNo"), t("statusCol")].map((h) => (
                        <th key={h} scope="col">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {x.articles.map((a) => (
                      <tr key={a.id}>
                        <td className="ai-td-lead max-w-80 truncate">
                          <Link href={`/journal/articles/${a.id}`} style={{ fontWeight: 600 }}>{a.title}</Link>
                        </td>
                        <td>{a.author}</td>
                        <td>{a.categoryName ?? "—"}</td>
                        <td className="ai-mono">{a.pageNumber ?? "—"}</td>
                        <td><StatusBadge status={a.status} label={t(`status.${a.status}`)} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card title={t("editIssue")}>
            {x.status === "Published" ? <p className="text-sm text-ink-muted">{t("lockedIssue")}</p> : <IssueForm issue={x} />}
          </Card>
          <Card title={t("pages")}>
            <p className="text-sm text-ink-muted">{t("pagesHint")}</p>
            {x.pages.length ? <p className="mt-2 font-mono text-sm text-ink">{t("pagesCount", { count: x.pages.length, last: day(x.publishedAt) })}</p> : null}
          </Card>
        </div>
      </div>
    </div>
  );
}
