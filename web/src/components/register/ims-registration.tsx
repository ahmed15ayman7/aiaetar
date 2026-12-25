"use client";

import { Award, Check, ClipboardCheck, HardHat, Leaf, Puzzle } from "lucide-react";
import { useTranslations } from "next-intl";

import { ImsForm } from "@/components/register/ims-form";
import { GoldDivider } from "@/components/ui/gold-divider";
import { FadeIn } from "@/components/ui/motion";

const facts = ["days", "hours", "standards", "fee"] as const;
const modules = [
  { key: "m1", Icon: Award },
  { key: "m2", Icon: Leaf },
  { key: "m3", Icon: HardHat },
  { key: "m4", Icon: Puzzle },
  { key: "m5", Icon: ClipboardCheck },
] as const;
const receive = ["r1", "r2", "r3", "r4"] as const;

export function ImsRegistration() {
  const t = useTranslations("ims");

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <FadeIn className="text-center">
        <span className="section-label">{t("badge")}</span>
        <h1 className="font-heading mx-auto mt-5 max-w-4xl text-3xl font-extrabold leading-tight text-white sm:text-5xl">
          {t("title")}
        </h1>
        <GoldDivider className="mx-auto mt-5 max-w-xs" />
        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300">{t("subtitle")}</p>
        <a
          href="#register"
          className="gold-shimmer mt-7 inline-block rounded-lg bg-gold-gradient px-8 py-3 text-sm font-semibold text-[#0c1a33]"
        >
          {t("cta")}
        </a>
      </FadeIn>

      <dl className="glass-panel mt-12 grid grid-cols-2 gap-y-6 rounded-2xl p-6 text-center lg:grid-cols-4">
        {facts.map((key) => (
          <div key={key} className="flex flex-col-reverse gap-1">
            <dt className="text-xs text-slate-400">{t(`facts.${key}.label`)}</dt>
            <dd className="font-heading text-3xl font-bold text-[#ebd190]">{t(`facts.${key}.value`)}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-center text-xs text-slate-400">{t("feeNote")}</p>

      <div className="mt-14 grid items-start gap-10 lg:grid-cols-2 lg:gap-14">
        <div className="space-y-10">
          <section>
            <h2 className="font-heading text-2xl font-bold text-white">{t("modulesTitle")}</h2>
            <ol className="mt-5 space-y-4">
              {modules.map(({ key, Icon }) => (
                <li key={key} className="flex items-start gap-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-[#c4854a]/40 bg-[#c4854a]/15 text-[#c4854a]">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-white">{t(`modules.${key}.title`)}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-400">{t(`modules.${key}.text`)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section>
            <h2 className="font-heading text-2xl font-bold text-white">{t("receiveTitle")}</h2>
            <ul className="mt-5 space-y-3">
              {receive.map((key) => (
                <li key={key} className="flex items-start gap-3 text-sm leading-relaxed text-slate-300">
                  <Check className="mt-0.5 size-4 shrink-0 text-[#c4854a]" aria-hidden />
                  {t(`receive.${key}`)}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="font-heading text-2xl font-bold text-white">{t("audienceTitle")}</h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-300">{t("audience")}</p>
          </section>
        </div>

        <section id="register" className="scroll-mt-24">
          <h2 className="font-heading text-2xl font-bold text-white">{t("form.title")}</h2>
          <p className="mb-5 mt-2 text-sm text-slate-400">{t("form.subtitle")}</p>
          <ImsForm />
        </section>
      </div>

      <p className="mt-14 text-center text-xs text-slate-500">{t("legal")}</p>
    </div>
  );
}
