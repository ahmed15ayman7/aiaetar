import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, Download } from "lucide-react";

import { magazineIssue, periodOf } from "@/lib/magazine";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ period: string }> }): Promise<Metadata> {
  const { period } = await params;
  const result = await magazineIssue(period);
  return { title: result.ok && result.data ? result.data.title : "Issue | عدد" };
}

export default async function IssuePage({ params }: { params: Promise<{ period: string }> }) {
  const { period } = await params;
  if (!/^\d{4}-\d{2}$/.test(period)) notFound();
  const result = await magazineIssue(period);
  if (!result.ok || !result.data) notFound();
  const issue = result.data;

  return (
    <div className="py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <p className="mb-6 text-sm text-slate-400">
          <Link href="/magazine" className="hover:text-[#ebd190]">المجلة</Link> / <Link href="/magazine/issues" className="hover:text-[#ebd190]">الأعداد</Link> / {periodOf(issue)}
        </p>

        <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
          <div className="overflow-hidden rounded-2xl bg-[#0b2d5a]">
            {issue.coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={issue.coverUrl} alt={issue.title} className="aspect-[3/4] w-full object-cover" />
            ) : (
              <div className="flex aspect-[3/4] items-center justify-center text-[#c4854a]"><BookOpen className="size-12" aria-hidden /></div>
            )}
          </div>

          <div className="flex flex-col gap-3">
            <p className="font-heading text-xs uppercase tracking-widest text-[#c4854a]">
              Issue {issue.number} · {issue.month}/{issue.year}
            </p>
            <h1 className="font-heading text-3xl font-extrabold text-white" dir="auto">{issue.title}</h1>
            {issue.titleAr ? <p className="font-heading text-xl text-[#ebd190]" dir="rtl">{issue.titleAr}</p> : null}
            {issue.coverTopic ? <p className="text-sm text-slate-300">{issue.coverTopic}</p> : null}
            {issue.coverTopicAr ? <p className="text-sm text-slate-400" dir="rtl">{issue.coverTopicAr}</p> : null}

            <div className="mt-2 flex flex-wrap gap-3">
              <Link href={`/magazine/issues/${periodOf(issue)}/read`} className="rounded-xl bg-gradient-to-r from-[#9a6c3a] via-[#c4854a] to-[#ebd190] px-5 py-2.5 text-sm font-bold text-[#0c1a33]">
                Read online | اقرأ العدد
              </Link>
              {issue.pdfUrl ? (
                <a href={issue.pdfUrl} className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/5">
                  <Download className="size-4" aria-hidden /> PDF
                </a>
              ) : null}
            </div>
          </div>
        </div>

        <section className="mt-14">
          <h2 className="font-heading mb-4 text-2xl font-bold text-white">In this issue | في هذا العدد</h2>
          {issue.articles.length === 0 ? (
            <p className="text-sm text-slate-400">No articles in this issue yet. لا توجد مقالات في هذا العدد بعد.</p>
          ) : (
            <ul className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-white/[0.03]">
              {issue.articles.map((a) => (
                <li key={a.id}>
                  <Link href={`/magazine/articles/${a.slug}`} className="flex items-start justify-between gap-4 px-5 py-4 hover:bg-white/5">
                    <div className="min-w-0">
                      <p className="font-heading font-semibold text-white" dir="auto">{a.title}</p>
                      {a.titleAr ? <p className="text-sm text-slate-400" dir="rtl">{a.titleAr}</p> : null}
                      <p className="mt-1 text-xs text-slate-500">{a.author}{a.categoryName ? ` · ${a.categoryName}` : ""}</p>
                    </div>
                    {a.pageNumber ? <span className="shrink-0 font-mono text-xs text-[#c4854a]">p. {a.pageNumber}</span> : null}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
