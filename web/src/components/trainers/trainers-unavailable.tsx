"use client";

import { useTranslations } from "next-intl";

import { GoldDivider } from "@/components/ui/gold-divider";

// The system did not answer. The page says so rather than falling back to a list the site no longer keeps: showing
// an old copy of the faculty would be a guess dressed as the institute's own page.
export function TrainersUnavailable() {
  const t = useTranslations("trainers");

  return (
    <div className="py-24">
      <div className="mx-auto max-w-xl px-4 text-center sm:px-6">
        <span className="section-label mb-5">{t("pageBadge")}</span>
        <h1 className="font-heading mt-5 text-3xl font-extrabold text-white sm:text-4xl">{t("unavailableTitle")}</h1>
        <GoldDivider className="mx-auto mt-5 max-w-xs" />
        <p className="mt-5 text-sm leading-relaxed text-slate-400">{t("unavailableBody")}</p>
        <a
          href="/contact"
          className="mt-6 inline-block rounded-xl border border-[#c4854a]/40 bg-[#c4854a]/10 px-5 py-2.5 text-sm font-bold text-[#ebd190] hover:bg-[#c4854a]/20"
        >
          {t("contactUs")}
        </a>
      </div>
    </div>
  );
}
