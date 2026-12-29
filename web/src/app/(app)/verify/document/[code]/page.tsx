import type { Metadata } from "next";
import { BadgeCheck, ShieldAlert, ShieldX } from "lucide-react";
import { cache } from "react";

import { Flipbook } from "@/components/verify/flipbook";
import { verifyDocument } from "@/lib/verify";

// The page behind the QR of every document that is not a certificate or a badge, a facility's manual included. It
// asks the system on each request, so a document withdrawn a minute ago does not still read as valid here.
export const dynamic = "force-dynamic";

const SITE = "https://aiaetar.com";

// The segment arrives encoded, and a person can send anything in it, "%FF" included: that is not a code we hold.
// Asked once per request, for the page and for its link preview.
const find = cache(async (segment: string) => {
  let code = "";
  try {
    code = decodeURIComponent(segment);
  } catch {}
  return { code, found: code ? await verifyDocument(code) : ("NotFound" as const) };
});

// What a chat app shows when the link is shared: the document's own name, number and cover. Search engines stay out:
// the page belongs to whoever holds the code.
export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code, found } = await find((await params).code);
  const robots = { index: false, follow: false };
  if (typeof found === "string") return { title: "Verify document | التحقق من الوثيقة", robots };

  const title = `${found.titleAr || found.title} · ${found.holderName}`;
  const description = [
    banner[found.status].titleAr,
    ...(found.titleAr && found.titleAr !== found.title ? [found.title] : []),
    `رقم الوثيقة ${found.number}`,
    ...(found.issuedAt ? [`صدرت ${date(found.issuedAt)}`] : []),
    ...(found.expiresAt ? [`صالحة حتى ${date(found.expiresAt)}`] : []),
  ].join(" · ");
  const images = found.hasFile || found.hasFileAr ? [{ url: `/api/document-cover/${encodeURIComponent(code)}`, width: 1200, height: 630, alt: title }] : [];
  return {
    metadataBase: new URL(SITE),
    title,
    description,
    robots,
    openGraph: { type: "article", siteName: "AIAETAR", title, description, url: `/verify/document/${encodeURIComponent(code)}`, images },
    twitter: { card: images.length ? "summary_large_image" : "summary", title, description, images },
  };
}

const banner = {
  Valid: { icon: BadgeCheck, title: "Document is authentic", titleAr: "هذه الوثيقة أصيلة وصادرة عن المعهد", tone: "border-green-500/40 bg-green-500/10 text-green-300" },
  Expired: { icon: ShieldAlert, title: "Document has expired", titleAr: "هذه الوثيقة منتهية الصلاحية", tone: "border-amber-500/40 bg-amber-500/10 text-amber-300" },
  Withdrawn: { icon: ShieldX, title: "Document was withdrawn and is no longer valid", titleAr: "هذه الوثيقة سُحبت ولم تعد سارية", tone: "border-red-500/40 bg-red-500/10 text-red-300" },
  NotFound: { icon: ShieldAlert, title: "No approved document matches this code", titleAr: "لا توجد وثيقة معتمدة بهذا الرمز", tone: "border-red-500/40 bg-red-500/10 text-red-300" },
  Unavailable: { icon: ShieldAlert, title: "Verification is unavailable, try again in a moment", titleAr: "خدمة التحقق غير متاحة الآن، حاول بعد قليل", tone: "border-amber-500/40 bg-amber-500/10 text-amber-300" },
};

const date = (value: string) => new Date(value).toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric" });

export default async function VerifyDocumentPage({ params }: { params: Promise<{ code: string }> }) {
  const { code, found } = await find((await params).code);
  const doc = typeof found === "string" ? null : found;
  const { icon: Icon, title, titleAr, tone } = banner[typeof found === "string" ? found : found.status];
  const rows = doc
    ? [
        ["Document | الوثيقة", `${doc.kindName} | ${doc.kindNameAr}`],
        ["Issued to | صادرة إلى", doc.holderName],
        ["Document No. | رقم الوثيقة", doc.number],
        ["Verification Code | رمز التحقق", code],
        ["Issued | تاريخ الإصدار", doc.issuedAt ? date(doc.issuedAt) : null],
        ["Valid Until | صالحة حتى", doc.expiresAt ? date(doc.expiresAt) : null],
      ].filter(([, value]) => value)
    : [];
  const files = [...(doc?.hasFileAr ? ["ar" as const] : []), ...(doc?.hasFile ? ["en" as const] : [])];

  return (
    <div className="py-16">
      <div className="mx-auto max-w-3xl px-4 pb-8 text-center sm:px-6">
        <span className="section-label mb-5">Document Verification | التحقق من الوثيقة</span>
        <h1 className="font-heading mt-5 text-3xl font-extrabold text-white sm:text-4xl">Verify Document</h1>
        <p className="mt-2 font-heading text-xl text-[#ebd190]">التحقق من صحة الوثيقة</p>
        {doc ? null : <p className="mt-4 break-all font-mono text-sm text-slate-400" dir="ltr">{code}</p>}
      </div>

      <div className="mx-auto max-w-2xl px-4 sm:px-6">
        <div className={`mb-6 flex items-center gap-3 rounded-2xl border px-5 py-4 ${tone}`}>
          <Icon className="size-8 shrink-0" aria-hidden />
          <div>
            <p className="font-heading font-bold">{title}</p>
            <p className="text-sm" dir="rtl">{titleAr}</p>
          </div>
        </div>

        {doc ? (
          <div className="overflow-hidden rounded-2xl border border-[#c4854a]/30 bg-white/[0.04] shadow-2xl">
            <div className="h-1.5 w-full bg-gradient-to-r from-[#9a6c3a] via-[#ebd190] to-[#9a6c3a]" />
            <div className="flex flex-col gap-2 border-b border-white/10 px-6 py-6 text-center">
              <p className="font-heading text-2xl font-extrabold text-[#ebd190]" dir="auto">{doc.title}</p>
              {doc.titleAr ? <p className="font-heading text-lg text-slate-300" dir="rtl">{doc.titleAr}</p> : null}
            </div>
            <dl className="grid sm:grid-cols-2">
              {rows.map(([label, value]) => (
                <div key={label} className="min-w-0 border-b border-white/5 px-5 py-4">
                  <dt className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">{label}</dt>
                  <dd className="mt-0.5 break-words text-sm font-medium text-white" dir="auto">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="px-6 py-4 text-center text-xs text-slate-400" dir="auto">{doc.disclaimer}</p>
          </div>
        ) : null}
      </div>

      {doc && files.length > 0 ? (
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <Flipbook source={`/api/verify-document/${encodeURIComponent(code)}`} name={doc.number} files={files} />
        </div>
      ) : null}
    </div>
  );
}
