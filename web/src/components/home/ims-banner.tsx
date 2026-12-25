"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

export function ImsBanner() {
  const t = useTranslations("ims");
  return (
    <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
      <div className="flex flex-col items-start gap-6 rounded-2xl border border-[#c4854a]/40 bg-[#c4854a]/10 p-6 sm:p-8 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs font-semibold text-[#ebd190]">{t("badge")}</p>
          <h2 className="font-heading mt-2 text-xl font-bold text-white sm:text-2xl">{t("title")}</h2>
          <p className="mt-2 text-sm text-slate-300">{t("bannerText")}</p>
        </div>
        <Link
          href="/register/ims"
          className="gold-shimmer shrink-0 rounded-lg bg-gold-gradient px-7 py-3 text-sm font-semibold text-[#0c1a33]"
        >
          {t("cta")}
        </Link>
      </div>
    </section>
  );
}
