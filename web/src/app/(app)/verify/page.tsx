import type { Metadata } from "next";
import { Search, ShieldAlert } from "lucide-react";

import { CertificateCard } from "@/components/verify/certificate-card";
import { searchCertificates } from "@/lib/verify";

// Checks run against the system's register on every request, never against a copy of it.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Verify certificate | التحقق من الشهادة",
  description: "Check an AIAETAR certificate against the institute's register.",
};

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ serial?: string; firstName?: string }>;
}) {
  const params = await searchParams;
  const serial = params.serial?.trim() ?? "";
  const firstName = params.firstName?.trim() ?? "";
  const searched = serial.length > 0 && firstName.length > 0;
  const outcome = searched ? await searchCertificates({ serial, firstName }) : null;

  return (
    <div className="py-16">
      <div className="mx-auto max-w-3xl px-4 pb-12 text-center sm:px-6">
        <span className="section-label mb-5">Certificate Verification | التحقق من الشهادة</span>
        <h1 className="font-heading mt-5 text-4xl font-extrabold text-white sm:text-5xl">Verify Certificate</h1>
        <p className="mt-2 font-heading text-2xl text-[#ebd190]">التحقق من صحة الشهادة</p>
        <p className="mx-auto mt-5 max-w-lg text-sm leading-relaxed text-slate-300">
          Enter the <strong className="text-white">certificate number</strong> and the holder&apos;s{" "}
          <strong className="text-white">first name</strong> to check it against the institute&apos;s register.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-slate-400" dir="rtl">
          أدخل <strong className="text-white">رقم الشهادة</strong> و<strong className="text-white">الاسم الأول</strong>{" "}
          لصاحب الشهادة للتحقق من سجل المعهد.
        </p>
      </div>

      <div className="mx-auto max-w-2xl px-4 sm:px-6">
        <form method="get" className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-[#c4854a]" aria-hidden />
            <input
              type="text"
              name="serial"
              required
              defaultValue={serial}
              placeholder="Certificate No. | رقم الشهادة"
              aria-label="Certificate number"
              className="w-full rounded-2xl border border-white/15 bg-white/5 py-4 ps-12 pe-5 text-base text-white placeholder:text-slate-500 focus:border-[#c4854a]/60 focus:outline-none"
            />
          </div>
          <div className="relative flex-1">
            <input
              type="text"
              name="firstName"
              required
              defaultValue={firstName}
              placeholder="First name | الاسم الأول"
              aria-label="Holder first name"
              className="w-full rounded-2xl border border-white/15 bg-white/5 px-5 py-4 text-base text-white placeholder:text-slate-500 focus:border-[#c4854a]/60 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-2xl bg-gradient-to-r from-[#9a6c3a] via-[#c4854a] to-[#ebd190] px-6 py-4 text-base font-bold text-[#0c1a33] transition hover:opacity-90"
          >
            Verify | تحقق
          </button>
        </form>

        {outcome && outcome.records.length > 0
          ? outcome.records.map((r) => <CertificateCard key={r.certificate.verifyCode} record={r} />)
          : null}

        {outcome && outcome.records.length === 0 ? (
          <div className="mt-8 flex flex-col items-center gap-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-8 py-10 text-center">
            <ShieldAlert className="size-16 text-red-400" aria-hidden />
            <div>
              <p className="font-heading text-xl font-bold text-red-300">
                {outcome.status === "ChallengeRequired"
                  ? "A human check is required"
                  : outcome.status === "Unavailable"
                    ? "Verification is unavailable"
                    : outcome.status === "Invalid"
                      ? "Enter the number and the first name"
                      : "Certificate not found"}
              </p>
              <p className="mt-1 text-sm text-red-400" dir="rtl">
                {outcome.status === "ChallengeRequired"
                  ? "مطلوب تحقق بشري قبل المتابعة"
                  : outcome.status === "Unavailable"
                    ? "خدمة التحقق غير متاحة الآن"
                    : outcome.status === "Invalid"
                      ? "أدخل رقم الشهادة والاسم الأول"
                      : "لم يتم العثور على شهادة بهذه البيانات"}
              </p>
            </div>
            <p className="max-w-sm text-sm text-slate-400">
              {outcome.status === "ChallengeRequired"
                ? "Too many checks were made from this connection. Try again in a few minutes."
                : outcome.status === "Unavailable"
                  ? "The register did not answer. Please try again in a moment."
                  : "Nothing in the register matches that number and name. Check the certificate and try again."}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
