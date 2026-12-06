import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";

import { magazineIssues, periodOf } from "@/lib/magazine";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Magazine issues | أعداد المجلة" };

export default async function IssuesPage({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
  const params = await searchParams;
  const year = params.year && /^\d{4}$/.test(params.year) ? Number(params.year) : undefined;
  const result = await magazineIssues(year);
  const issues = result.ok && result.data ? result.data.items : [];

  const years = Array.from(new Set(issues.map((i) => i.year))).sort((a, b) => b - a);

  return (
    <div className="py-16">
      <div className="mx-auto max-w-3xl px-4 pb-10 text-center sm:px-6">
        <span className="section-label mb-5">The Magazine | المجلة</span>
        <h1 className="font-heading mt-5 text-4xl font-extrabold text-white sm:text-5xl">Issues</h1>
        <p className="mt-2 font-heading text-2xl text-[#ebd190]">الأعداد</p>
        <p className="mt-4 text-sm text-slate-400">Every published issue, newest first. كل الأعداد المنشورة، الأحدث أولًا.</p>
      </div>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {years.length > 1 ? (
          <div className="mb-8 flex flex-wrap justify-center gap-2">
            <Link href="/magazine/issues" className={`rounded-full border px-4 py-1.5 text-sm ${!year ? "border-[#c4854a] text-[#ebd190]" : "border-white/15 text-slate-300"}`}>
              All | الكل
            </Link>
            {years.map((y) => (
              <Link key={y} href={`/magazine/issues?year=${y}`} className={`rounded-full border px-4 py-1.5 text-sm ${year === y ? "border-[#c4854a] text-[#ebd190]" : "border-white/15 text-slate-300"}`}>
                {y}
              </Link>
            ))}
          </div>
        ) : null}

        {issues.length === 0 ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-white/10 bg-white/[0.03] px-8 py-12 text-center">
            <BookOpen className="mx-auto size-12 text-[#c4854a]" aria-hidden />
            <p className="mt-4 font-heading text-lg font-bold text-white">No issues published yet</p>
            <p className="mt-1 text-sm text-slate-400" dir="rtl">لم يُنشر أي عدد بعد.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
            {issues.map((i) => (
              <Link key={i.id} href={`/magazine/issues/${periodOf(i)}`} className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] transition hover:border-[#c4854a]/50">
                <div className="aspect-[3/4] w-full overflow-hidden bg-[#0b2d5a]">
                  {i.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={i.coverUrl} alt={i.title} className="size-full object-cover" />
                  ) : (
                    <div className="flex size-full items-center justify-center text-[#c4854a]"><BookOpen className="size-10" aria-hidden /></div>
                  )}
                </div>
                <div className="flex flex-col gap-1 p-4">
                  <p className="font-heading text-xs uppercase tracking-widest text-[#c4854a]">{i.month}/{i.year} · {i.number}</p>
                  <p className="font-heading text-base font-bold text-white" dir="auto">{i.title}</p>
                  {i.titleAr ? <p className="text-sm text-slate-400" dir="rtl">{i.titleAr}</p> : null}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
