import { cleanHtml } from "@/lib/server/sanitize";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Card, Detail, PageHead, StatusBadge } from "@/components/ui";
import { dateTime } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { ArticleForm, type Article } from "../article-form";
import { ArticlePublish } from "./article-publish";
import { DeleteButton } from "@/components/delete-button";
import { PromoteButton } from "@/components/promote-button";
import { inTestEnvironment } from "@/lib/server/environment";


type Details = Article & { id: string; slug: string; status: string; publishedAt?: string | null; categoryName?: string | null; issueRef?: string | null };
type Issues = { items: { id: string; number: number; year: number; month: number; title: string }[] };
type Category = { id: string; name: string };

export default async function ArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const me = await currentUser();
  if (!me.permissions.includes("magazine.edit")) notFound();
  const canPublish = me.permissions.includes("magazine.publish");

  const { id } = await params;
  const [t, journal, result, issues, categories, inTest] = await Promise.all([
    getTranslations("journal.articleForm"),
    getTranslations("journal"),
    backendGet<Details>(`magazine/articles/${id}`),
    backendGet<Issues>("magazine/issues?pageSize=100"),
    backendGet<Category[]>("magazine/categories"),
    inTestEnvironment(),
  ]);
  if (!result.success || !result.data) notFound();
  const a = result.data;

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title={a.title ?? ""}
        subtitle={<span className="font-mono text-[13px]" dir="ltr">{a.slug}</span>}
        actions={<>{a.status === "Draft" ? <DeleteButton path={`magazine/articles/${a.id}`} back="/journal/articles" /> : null}{canPublish && inTest ? <PromoteButton kind="articles" id={a.id} /> : null}{canPublish ? <ArticlePublish id={a.id} status={a.status} /> : null}</>}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          <Card title={journal("articles.title")} extra={<StatusBadge status={a.status} label={journal(`status.${a.status}`)} />}>
            <Detail
              items={[
                [journal("author"), a.author],
                [journal("category"), a.categoryName],
                [journal("issue"), a.issueRef],
                [journal("pageNo"), a.pageNumber ? `${a.pageNumber}` : null],
                [journal("titleAr"), a.titleAr ? <span dir="rtl">{a.titleAr}</span> : null],
                [t("summary"), a.summary],
                [t("summaryAr"), a.summaryAr ? <span dir="rtl">{a.summaryAr}</span> : null],
                [journal("publishedAt"), a.publishedAt ? <span className="font-mono">{dateTime(a.publishedAt)}</span> : null],
              ]}
            />
          </Card>

          {a.bodyHtml ? (
            <Card title={journal("body")}>
              <div className="prose-sm max-w-none text-sm leading-7 text-ink" dangerouslySetInnerHTML={{ __html: cleanHtml(a.bodyHtml) }} />
            </Card>
          ) : null}
          {a.bodyHtmlAr ? (
            <Card title={journal("bodyAr")}>
              <div dir="rtl" className="max-w-none text-sm leading-7 text-ink" dangerouslySetInnerHTML={{ __html: cleanHtml(a.bodyHtmlAr) }} />
            </Card>
          ) : null}
        </div>

        <Card title={t("editTitle")}>
          <ArticleForm
            article={a}
            issues={(issues.data?.items ?? []).map((x) => ({ id: x.id, label: `#${x.number} · ${x.year}-${String(x.month).padStart(2, "0")} · ${x.title}` }))}
            categories={(categories.data ?? []).map((c) => ({ id: c.id, label: c.name }))}
          />
        </Card>
      </div>

      <Link href="/journal/articles" className="text-sm text-accent-ink hover:underline">{journal("articles.title")}</Link>
    </div>
  );
}
