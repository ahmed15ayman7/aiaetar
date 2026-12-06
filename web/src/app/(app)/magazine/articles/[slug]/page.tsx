import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { magazineArticle, periodOf } from "@/lib/magazine";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const result = await magazineArticle(decodeURIComponent(slug));
  if (!result.ok || !result.data) return { title: "Article | مقال" };
  return { title: result.data.title, description: result.data.summary ?? undefined };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await magazineArticle(decodeURIComponent(slug));
  if (!result.ok || !result.data) notFound();
  const article = result.data;

  return (
    <div className="py-16">
      <article className="mx-auto max-w-3xl px-4 sm:px-6">
        <p className="mb-4 text-sm text-slate-400">
          <Link href="/magazine" className="hover:text-[#ebd190]">المجلة</Link>
          {article.issue ? (
            <>
              {" / "}
              <Link href={`/magazine/issues/${periodOf(article.issue)}`} className="hover:text-[#ebd190]">{article.issue.title}</Link>
            </>
          ) : null}
        </p>

        <p className="font-heading text-xs uppercase tracking-widest text-[#c4854a]">
          {article.categoryName ?? "Article"}{article.pageNumber ? ` · p. ${article.pageNumber}` : ""}
        </p>
        <h1 className="font-heading mt-3 text-3xl font-extrabold text-white sm:text-4xl" dir="auto">{article.title}</h1>
        {article.titleAr ? <p className="font-heading mt-2 text-2xl text-[#ebd190]" dir="rtl">{article.titleAr}</p> : null}
        <p className="mt-3 text-sm text-slate-400">
          {article.author}
          {article.publishedAt ? ` · ${new Date(article.publishedAt).toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric" })}` : ""}
        </p>

        {article.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={article.imageUrl} alt={article.title} className="mt-6 w-full rounded-2xl border border-white/10" />
        ) : null}

        {article.summary ? <p className="mt-6 text-lg leading-relaxed text-slate-200">{article.summary}</p> : null}
        {article.summaryAr ? <p className="mt-2 text-lg leading-relaxed text-slate-300" dir="rtl">{article.summaryAr}</p> : null}

        {article.bodyHtml ? (
          <div className="prose-invert mt-8 flex flex-col gap-4 text-base leading-relaxed text-slate-200 [&_a]:text-[#ebd190] [&_a]:underline [&_blockquote]:border-s-2 [&_blockquote]:border-[#c4854a] [&_blockquote]:ps-4 [&_h2]:font-heading [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-white [&_h3]:font-heading [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-white [&_img]:rounded-xl [&_li]:ms-6 [&_ol]:list-decimal [&_ul]:list-disc"
            dir="auto"
            dangerouslySetInnerHTML={{ __html: article.bodyHtml }}
          />
        ) : null}
        {article.bodyHtmlAr ? (
          <div className="mt-8 flex flex-col gap-4 border-t border-white/10 pt-8 text-base leading-relaxed text-slate-200 [&_a]:text-[#ebd190] [&_a]:underline [&_h2]:font-heading [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-white [&_li]:ms-6 [&_ol]:list-decimal [&_ul]:list-disc"
            dir="rtl"
            dangerouslySetInnerHTML={{ __html: article.bodyHtmlAr }}
          />
        ) : null}
      </article>
    </div>
  );
}
