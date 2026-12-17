import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Download } from "lucide-react";

import { magazineIssue, periodOf } from "@/lib/magazine";

// The reader the API's ReadUrl points at: {site}/magazine/issues/{year}-{month}/read#p={page}. Each page image
// carries its own id so the anchor lands on the right spread.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ period: string }> }): Promise<Metadata> {
  const { period } = await params;
  const result = await magazineIssue(period);
  return { title: result.ok && result.data ? `${result.data.title} — read | اقرأ` : "Read | اقرأ" };
}

export default async function ReadIssuePage({ params }: { params: Promise<{ period: string }> }) {
  const { period } = await params;
  if (!/^\d{4}-\d{2}$/.test(period)) notFound();
  const result = await magazineIssue(period);
  if (!result.ok || !result.data) notFound();
  const issue = result.data;
  const pages = [...issue.pages].sort((a, b) => a.pageNumber - b.pageNumber);

  return (
    <div className="py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-slate-400">
              <Link href={`/magazine/issues/${periodOf(issue)}`} className="hover:text-[#ebd190]">← {issue.title}</Link>
            </p>
            <h1 className="font-heading mt-2 text-2xl font-extrabold text-white" dir="auto">{issue.title}</h1>
            {issue.titleAr ? <p className="font-heading text-lg text-[#ebd190]" dir="rtl">{issue.titleAr}</p> : null}
          </div>
          {issue.pdfUrl ? (
            <a href={issue.pdfUrl} className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold text-white hover:bg-white/5">
              <Download className="size-4" aria-hidden /> PDF
            </a>
          ) : null}
        </div>

        {pages.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-8 py-12 text-center">
            <p className="font-heading text-lg font-bold text-white">This issue has no page images yet</p>
            <p className="mt-1 text-sm text-slate-400" dir="rtl">لا توجد صور صفحات لهذا العدد بعد.</p>
            {issue.pdfUrl ? <p className="mt-3 text-sm text-slate-400">The PDF above is available.</p> : null}
          </div>
        ) : (
          <ol className="flex flex-col gap-6">
            {pages.map((p) => (
              <li key={p.pageNumber} id={`p-${p.pageNumber}`} className="scroll-mt-24">
                {p.largeImageUrl || p.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={(p.largeImageUrl || p.imageUrl) as string}
                    alt={`Page ${p.pageNumber}`}
                    className="w-full rounded-xl border border-white/10 bg-white"
                    loading={p.pageNumber <= 2 ? "eager" : "lazy"}
                  />
                ) : null}
                {p.text ? <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-300" dir="auto">{p.text}</p> : null}
                <p className="mt-2 text-center font-mono text-xs text-slate-500">{p.pageNumber}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
