import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, CalendarDays } from "lucide-react";

import { magazineHome, periodOf, type IssueSummary } from "@/lib/magazine";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Magazine | المجلة",
  description: "The AIAETAR magazine: issues, articles and research from the institute.",
};

const monthName = (m: number) =>
  new Date(Date.UTC(2026, m - 1, 1)).toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" });

function IssueCard({ issue }: { issue: IssueSummary }) {
  return (
    <Link
      href={`/magazine/issues/${periodOf(issue)}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] transition hover:border-[#c4854a]/50"
    >
      <div className="aspect-[3/4] w-full overflow-hidden bg-[#0b2d5a]">
        {issue.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={issue.coverUrl} alt={issue.title} className="size-full object-cover transition group-hover:scale-[1.02]" />
        ) : (
          <div className="flex size-full items-center justify-center text-[#c4854a]"><BookOpen className="size-10" aria-hidden /></div>
        )}
      </div>
      <div className="flex flex-col gap-1 p-4">
        <p className="font-heading text-xs uppercase tracking-widest text-[#c4854a]">
          {monthName(issue.month)} {issue.year} · {issue.number}
        </p>
        <p className="font-heading text-base font-bold text-white" dir="auto">{issue.title}</p>
        {issue.titleAr ? <p className="text-sm text-slate-400" dir="rtl">{issue.titleAr}</p> : null}
      </div>
    </Link>
  );
}

export default async function MagazinePage() {
  const result = await magazineHome();
  const home = result.ok ? result.data : null;
  const latest = home?.latestIssue ?? null;
  const empty = !latest && (home?.recentIssues.length ?? 0) === 0 && (home?.latestArticles.length ?? 0) === 0;

  return (
    <div className="py-16">
      <div className="mx-auto max-w-3xl px-4 pb-12 text-center sm:px-6">
        <span className="section-label mb-5">The Magazine | المجلة</span>
        <h1 className="font-heading mt-5 text-4xl font-extrabold text-white sm:text-5xl">AIAETAR Magazine</h1>
        <p className="mt-2 font-heading text-2xl text-[#ebd190]">مجلة المعهد</p>
        <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-slate-300">
          Issues, articles and research from the institute. Reading, downloading and printing are free.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-slate-400" dir="rtl">
          أعداد المقالات والأبحاث الصادرة عن المعهد. القراءة والتحميل والطباعة مجانًا للجميع.
        </p>
      </div>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {empty ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-white/10 bg-white/[0.03] px-8 py-12 text-center">
            <BookOpen className="mx-auto size-12 text-[#c4854a]" aria-hidden />
            <p className="mt-4 font-heading text-lg font-bold text-white">No issues published yet</p>
            <p className="mt-1 text-sm text-slate-400" dir="rtl">لم يُنشر أي عدد بعد.</p>
            <p className="mt-3 text-xs text-slate-500">The first issue will appear here as soon as it is published.</p>
          </div>
        ) : null}

        {latest ? (
          <section className="mb-14 grid gap-8 rounded-3xl border border-white/10 bg-white/[0.03] p-6 sm:p-8 lg:grid-cols-[240px_1fr]">
            <Link href={`/magazine/issues/${periodOf(latest)}`} className="overflow-hidden rounded-xl bg-[#0b2d5a]">
              {latest.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={latest.coverUrl} alt={latest.title} className="aspect-[3/4] w-full object-cover" />
              ) : (
                <div className="flex aspect-[3/4] items-center justify-center text-[#c4854a]"><BookOpen className="size-12" aria-hidden /></div>
              )}
            </Link>
            <div className="flex flex-col justify-center gap-3">
              <p className="font-heading text-xs uppercase tracking-widest text-[#c4854a]">Latest issue · أحدث عدد</p>
              <h2 className="font-heading text-2xl font-extrabold text-white" dir="auto">{latest.title}</h2>
              {latest.titleAr ? <p className="font-heading text-lg text-[#ebd190]" dir="rtl">{latest.titleAr}</p> : null}
              <p className="flex items-center gap-2 text-sm text-slate-400">
                <CalendarDays className="size-4" aria-hidden /> {monthName(latest.month)} {latest.year}
              </p>
              <div className="mt-2 flex flex-wrap gap-3">
                <Link href={`/magazine/issues/${periodOf(latest)}/read`} className="rounded-xl bg-gradient-to-r from-[#9a6c3a] via-[#c4854a] to-[#ebd190] px-5 py-2.5 text-sm font-bold text-[#0c1a33]">
                  Read online | اقرأ العدد
                </Link>
                <Link href={`/magazine/issues/${periodOf(latest)}`} className="rounded-xl border border-white/20 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/5">
                  Contents | المحتويات
                </Link>
              </div>
            </div>
          </section>
        ) : null}

        {home && home.recentIssues.length > 0 ? (
          <section className="mb-14">
            <h2 className="font-heading mb-5 text-2xl font-bold text-white">Issues | الأعداد</h2>
            <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
              {home.recentIssues.map((i) => <IssueCard key={i.id} issue={i} />)}
            </div>
            <Link href="/magazine/issues" className="mt-6 inline-block text-sm font-semibold text-[#ebd190] underline">
              All issues | كل الأعداد
            </Link>
          </section>
        ) : null}

        {home && home.latestArticles.length > 0 ? (
          <section>
            <h2 className="font-heading mb-5 text-2xl font-bold text-white">Articles | المقالات</h2>
            <ul className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-white/[0.03]">
              {home.latestArticles.map((a) => (
                <li key={a.id}>
                  <Link href={`/magazine/articles/${a.slug}`} className="flex flex-col gap-1 px-5 py-4 hover:bg-white/5">
                    <p className="font-heading font-semibold text-white" dir="auto">{a.title}</p>
                    {a.titleAr ? <p className="text-sm text-slate-400" dir="rtl">{a.titleAr}</p> : null}
                    <p className="text-xs text-slate-500">{a.author}{a.categoryName ? ` · ${a.categoryName}` : ""}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}
