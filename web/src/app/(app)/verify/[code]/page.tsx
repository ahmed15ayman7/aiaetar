import type { Metadata } from "next";
import Link from "next/link";
import { Search, ShieldAlert } from "lucide-react";

import { CertificateCard } from "@/components/verify/certificate-card";
import { verifyByCode } from "@/lib/verify";

// The page behind every certificate's QR code. It asks the system on each request: a certificate suspended or
// revoked a minute ago must not still read as valid here.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Verify certificate | التحقق من الشهادة",
  robots: { index: false, follow: false },
};

export default async function VerifyCodePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  // A QR reader or a person can send anything in this segment, including "%FF", which decodeURIComponent throws on.
  // A malformed code is simply not a code we hold, so it is not found rather than a server error.
  let decoded = "";
  try {
    decoded = decodeURIComponent(code);
  } catch {
    decoded = "";
  }
  const { status, records } = decoded.length > 0 ? await verifyByCode(decoded) : { status: "NotFound" as const, records: [] };
  const record = records[0] ?? null;

  return (
    <div className="py-16">
      <div className="mx-auto max-w-3xl px-4 pb-8 text-center sm:px-6">
        <span className="section-label mb-5">Certificate Verification | التحقق من الشهادة</span>
        <h1 className="font-heading mt-5 text-3xl font-extrabold text-white sm:text-4xl">Verify Certificate</h1>
        <p className="mt-2 font-heading text-xl text-[#ebd190]">التحقق من صحة الشهادة</p>
        <p className="mt-4 font-mono text-sm text-slate-400" dir="ltr">{decoded}</p>
      </div>

      <div className="mx-auto max-w-2xl px-4 sm:px-6">
        {record ? (
          <CertificateCard record={record} />
        ) : (
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-8 py-10 text-center">
            <ShieldAlert className="size-16 text-red-400" aria-hidden />
            <div>
              <p className="font-heading text-xl font-bold text-red-300">
                {status === "ChallengeRequired"
                  ? "A human check is required"
                  : status === "Unavailable"
                    ? "Verification is unavailable"
                    : "Certificate not found"}
              </p>
              <p className="mt-1 text-sm text-red-400" dir="rtl">
                {status === "ChallengeRequired"
                  ? "مطلوب تحقق بشري قبل المتابعة"
                  : status === "Unavailable"
                    ? "خدمة التحقق غير متاحة الآن"
                    : "لم يتم العثور على الشهادة"}
              </p>
            </div>
            <p className="max-w-sm text-sm text-slate-400">
              {status === "ChallengeRequired"
                ? "Too many checks were made from this connection. Try again in a few minutes."
                : status === "Unavailable"
                  ? "The register did not answer. Please try again in a moment."
                  : "No record matches this code. Check the QR or the number printed on the certificate."}
            </p>
            <Link href="/verify" className="mt-2 inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/5">
              <Search className="size-4" aria-hidden /> Search by number | ابحث برقم الشهادة
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
