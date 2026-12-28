import type { Metadata } from "next";
import { BadgeCheck, ShieldAlert, ShieldX } from "lucide-react";

import { verifyBadge } from "@/lib/verify";

// The page behind a facility badge's QR. It asks the system on each request, so a badge withdrawn a minute ago does
// not still read as valid here.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Verify badge | التحقق من البادج",
  robots: { index: false, follow: false },
};

const banner = {
  Valid: { icon: BadgeCheck, title: "Qualification badge is valid", titleAr: "بادج التأهيل ساري", tone: "border-green-500/40 bg-green-500/10 text-green-300" },
  Expired: { icon: ShieldAlert, title: "Badge has expired", titleAr: "هذا البادج منتهي الصلاحية", tone: "border-amber-500/40 bg-amber-500/10 text-amber-300" },
  Suspended: { icon: ShieldAlert, title: "Badge is suspended and is not valid now", titleAr: "هذا البادج موقوف وغير ساري حالياً", tone: "border-amber-500/40 bg-amber-500/10 text-amber-300" },
  Withdrawn: { icon: ShieldX, title: "Badge was withdrawn and is no longer valid", titleAr: "هذا البادج سُحب ولم يعد سارياً", tone: "border-red-500/40 bg-red-500/10 text-red-300" },
  NotFound: { icon: ShieldAlert, title: "Badge not found: no issued badge matches this code", titleAr: "لا يوجد بادج صادر بهذا الرمز", tone: "border-red-500/40 bg-red-500/10 text-red-300" },
  Unavailable: { icon: ShieldAlert, title: "Verification is unavailable, try again in a moment", titleAr: "خدمة التحقق غير متاحة الآن، حاول بعد قليل", tone: "border-amber-500/40 bg-amber-500/10 text-amber-300" },
};

const date = (value: string) => new Date(value).toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric" });

export default async function VerifyBadgePage({ params }: { params: Promise<{ code: string }> }) {
  // The segment arrives encoded, and a person can send anything in it, "%FF" included: that is not a code we hold.
  let code = "";
  try {
    code = decodeURIComponent((await params).code).trim();
  } catch {}

  const found = code ? await verifyBadge(code) : "NotFound";
  const badge = typeof found === "string" ? null : found;
  const { icon: Icon, title, titleAr, tone } = banner[typeof found === "string" ? found : found.status];
  const rows = badge
    ? [
        ["Field | المجال", badge.field],
        ["Scope | النطاق", badge.scope],
        ["Badge No. | رقم البادج", badge.number],
        ["Verification Code | رمز التحقق", code],
        ["Issued | تاريخ الإصدار", badge.issuedAt ? date(badge.issuedAt) : null],
        ["Valid Until | صالح حتى", badge.expiresAt ? date(badge.expiresAt) : null],
      ].filter(([, value]) => value)
    : [];

  return (
    <div className="py-16">
      <div className="mx-auto max-w-3xl px-4 pb-8 text-center sm:px-6">
        <span className="section-label mb-5">Badge Verification | التحقق من البادج</span>
        <h1 className="font-heading mt-5 text-3xl font-extrabold text-white sm:text-4xl">Verify Badge</h1>
        <p className="mt-2 font-heading text-xl text-[#ebd190]">التحقق من بادج التأهيل</p>
        {badge ? null : <p className="mt-4 break-all font-mono text-sm text-slate-400" dir="ltr">{code}</p>}
      </div>

      <div className="mx-auto max-w-2xl px-4 sm:px-6">
        <div className={`mb-6 flex items-center gap-3 rounded-2xl border px-5 py-4 ${tone}`}>
          <Icon className="size-8 shrink-0" aria-hidden />
          <div>
            <p className="font-heading font-bold">{title}</p>
            <p className="text-sm" dir="rtl">{titleAr}</p>
          </div>
        </div>

        {badge ? (
          <div className="overflow-hidden rounded-2xl border border-[#c4854a]/30 bg-white/[0.04] shadow-2xl">
            <div className="h-1.5 w-full bg-gradient-to-r from-[#9a6c3a] via-[#ebd190] to-[#9a6c3a]" />
            <div className="flex flex-col gap-2 border-b border-white/10 px-6 py-6 text-center">
              <p className="font-heading text-2xl font-extrabold text-[#ebd190]" dir="auto">{badge.facilityName}</p>
              {/* The guide's approved statement (section 2.3). It is a claim, so only a badge in force makes it. */}
              {badge.status === "Valid" ? (
                <>
                  <p className="text-sm text-slate-300">
                    Qualified by the American Institute of Applied Education for Tourism &amp; Administrative Research (AIAETAR).
                  </p>
                  <p className="text-sm text-slate-300" dir="rtl">مؤهَّلة من المعهد الأمريكي للتعليم التطبيقي للسياحة والبحوث الإدارية (AIAETAR).</p>
                </>
              ) : null}
            </div>
            <dl className="grid sm:grid-cols-2">
              {rows.map(([label, value]) => (
                <div key={label} className="min-w-0 border-b border-white/5 px-5 py-4">
                  <dt className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">{label}</dt>
                  <dd className="mt-0.5 break-words text-sm font-medium text-white" dir="auto">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-col gap-1 px-6 py-4 text-center text-xs text-slate-400">
              <p>{badge.disclaimer}</p>
              {/* The API sends the English sentence only; this is its Arabic twin, BadgeWording.DisclaimerAr. */}
              <p dir="rtl">بادج تأهيل صادر عن المعهد الأمريكي للتعليم التطبيقي، وليس شهادة ISO صادرة عن جهة مانحة معتمدة.</p>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
