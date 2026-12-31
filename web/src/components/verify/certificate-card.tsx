import { BadgeCheck, CalendarDays, FileText, MapPin, ShieldAlert, ShieldX, User } from "lucide-react";

import type { VerifiedRecord } from "@/lib/verify";
import { CertificatePreview } from "./certificate-preview";
import { DownloadPdf } from "./download-pdf";
import { Flipbook } from "./flipbook";

// One verified certificate, exactly as the system returned it. Shared by the search page and the QR page so both
// show the same thing; no hooks, so either can render it.
const banner: Record<string, { title: string; titleAr: string; note: string; noteAr: string; tone: string }> = {
  Valid: {
    title: "Certificate is authentic",
    titleAr: "هذه الشهادة أصيلة وصادرة عن المعهد",
    note: "The record matches the institute's register.",
    noteAr: "البيانات مطابقة لسجل المعهد.",
    tone: "border-green-500/40 bg-green-500/10 text-green-300",
  },
  Expired: {
    title: "Certificate has expired",
    titleAr: "هذه الشهادة منتهية الصلاحية",
    note: "It was issued by the institute but its validity period has ended.",
    noteAr: "صادرة عن المعهد لكن مدة صلاحيتها انتهت.",
    tone: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  },
  Suspended: {
    title: "Certificate is suspended",
    titleAr: "هذه الشهادة موقوفة",
    note: "The institute has suspended this certificate; contact us before relying on it.",
    noteAr: "المعهد أوقف هذه الشهادة مؤقتًا؛ تواصل معنا قبل الاعتماد عليها.",
    tone: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  },
  Revoked: {
    title: "Certificate is revoked",
    titleAr: "هذه الشهادة ملغاة",
    note: "It was issued and later revoked, and it is no longer valid.",
    noteAr: "صدرت ثم أُلغيت، ولم تعد سارية.",
    tone: "border-red-500/40 bg-red-500/10 text-red-300",
  },
  OlderVersion: {
    title: "Superseded version",
    titleAr: "نسخة سابقة",
    note: "A corrected version of this certificate exists; this one is kept for the record.",
    noteAr: "توجد نسخة مصححة من هذه الشهادة، وهذه محفوظة للسجل فقط.",
    tone: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  },
};

function date(value?: string | null) {
  if (!value) return null;
  return new Date(value).toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric" });
}

export function CertificateCard({ record }: { record: VerifiedRecord }) {
  const { certificate: c, status } = record;
  const b = banner[status] ?? banner.Valid;
  const Icon = status === "Revoked" ? ShieldX : status === "Valid" ? BadgeCheck : ShieldAlert;

  // One record in both languages is named after neither.
  const title = c.pdfEnUrl ? c.title.replace(/ \(Arabic\)$/, "") : c.title;
  const source = `/api/verify-pdf/${encodeURIComponent(c.verifyCode)}`;
  const downloads = (
    <>
      {c.pdfUrl ? <DownloadPdf url={c.pdfUrl} source={source} filename={`AIAETAR-${c.serial}.pdf`} label={c.pdfEnUrl ? "Arabic PDF | الشهادة بالعربية" : "Download PDF | تحميل الشهادة"} /> : null}
      {c.pdfEnUrl ? <DownloadPdf url={c.pdfEnUrl} source={`${source}?lang=en`} filename={`AIAETAR-${c.serial}-en.pdf`} label="English PDF | الشهادة بالإنجليزية" /> : null}
    </>
  );

  return (
    <div className="mt-8">
      <div className={`mb-6 flex items-center gap-3 rounded-2xl border px-5 py-4 ${b.tone}`}>
        <Icon className="size-8 shrink-0" aria-hidden />
        <div>
          <p className="font-heading font-bold">{b.title}</p>
          <p className="text-sm" dir="rtl">{b.titleAr}</p>
          <p className="mt-1 text-xs opacity-80">{b.note}</p>
          <p className="text-xs opacity-80" dir="rtl">{b.noteAr}</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#c4854a]/30 bg-white/[0.04] shadow-2xl">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#9a6c3a] via-[#ebd190] to-[#9a6c3a]" />
        <div className="flex flex-col items-center gap-2 border-b border-white/10 px-6 py-6 text-center">
          <p className="font-heading text-xs font-bold uppercase tracking-widest text-[#c4854a]">
            American Institute of Applied Education | المعهد الأمريكي للتعليم التطبيقي
          </p>
          <p className="font-heading text-2xl font-extrabold text-[#ebd190]" dir="auto">{title}</p>
          {c.facilityName ? <p className="font-heading text-sm text-slate-300" dir="auto">{c.facilityName}</p> : null}
        </div>

        <div className="grid gap-0 sm:grid-cols-2">
          <Detail icon={User} label="Full Name | الاسم" value={c.holderName} dir="auto" />
          <Detail icon={FileText} label="Certificate No. | رقم الشهادة" value={c.serial} />
          <Detail icon={FileText} label="Verification Code | رمز التحقق" value={c.verifyCode} />
          {date(c.issuedAt) ? <Detail icon={CalendarDays} label="Issued | تاريخ الإصدار" value={date(c.issuedAt)!} /> : null}
          {date(c.expiresAt) ? <Detail icon={CalendarDays} label="Valid Until | صالحة حتى" value={date(c.expiresAt)!} /> : null}
          {c.version > 1 ? <Detail icon={FileText} label="Version | النسخة" value={String(c.version)} /> : null}
          {date(c.revokedAt) ? <Detail icon={ShieldX} label="Revoked | تاريخ الإلغاء" value={date(c.revokedAt)!} /> : null}
          {date(c.suspendedAt) ? <Detail icon={ShieldAlert} label="Suspended | تاريخ الإيقاف" value={date(c.suspendedAt)!} /> : null}
        </div>

        {c.previewUrl ? (
          <CertificatePreview src={c.previewUrl} alt={`${c.title} · ${c.holderName} · ${c.serial}`}>
          {downloads}
          {c.linkedInUrl ? (
            <a href={c.linkedInUrl} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/5">
              Add to LinkedIn | أضف إلى لينكدإن
            </a>
          ) : null}
          <a href={c.verifyUrl} className="text-xs text-slate-400 underline">
            {c.verifyUrl}
          </a>
          </CertificatePreview>
        ) : (
        <div className="flex flex-wrap items-center justify-center gap-3 border-t border-white/10 px-6 py-4">
          {downloads}
          {c.linkedInUrl ? (
            <a href={c.linkedInUrl} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/5">
              Add to LinkedIn | أضف إلى لينكدإن
            </a>
          ) : null}
          <a href={c.verifyUrl} className="text-xs text-slate-400 underline">
            {c.verifyUrl}
          </a>
        </div>
        )}
      </div>

      {/* A certificate in two files has no preview picture: it is read here, in the site's language. */}
      {c.pdfEnUrl ? (
        <div className="lg:-mx-32">
          <Flipbook source={source} name={c.serial} files={["ar", "en"]} />
        </div>
      ) : null}

      <p className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-slate-500">
        <MapPin className="size-3.5" aria-hidden />
        Checked against the institute&apos;s register now · تم التحقق من سجل المعهد الآن
      </p>
    </div>
  );
}

function Detail({ icon: Icon, label, value, dir }: { icon: React.ElementType; label: string; value: string; dir?: "rtl" | "ltr" | "auto" }) {
  return (
    <div className="flex items-start gap-3 border-b border-white/5 px-5 py-4 last:border-0">
      <Icon className="mt-0.5 size-4 shrink-0 text-[#c4854a]" aria-hidden />
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">{label}</p>
        <p className="mt-0.5 text-sm font-medium text-white" dir={dir}>{value}</p>
      </div>
    </div>
  );
}
