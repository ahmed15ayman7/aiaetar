"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";

import { RegistrationForm } from "@/components/register/registration-form";
import { GoldDivider } from "@/components/ui/gold-divider";
import type { RegistrationPageData } from "@/lib/registration";
import { useLanguageStore } from "@/stores/useLanguageStore";

export function RegistrationPage({ pages }: { pages: { en: RegistrationPageData; ar: RegistrationPageData } }) {
  const t = useTranslations("registration");
  const page = pages[useLanguageStore((s) => s.locale)];
  const fee = page.feeText ?? (page.fee > 0 ? t("egp", { amount: page.fee.toLocaleString("en-US") }) : null);
  const facts = [
    page.hours ? { label: t("hours"), value: page.hours } : null,
    page.modules.length ? { label: t("modules"), value: page.modules.length } : null,
    fee ? { label: t("fee"), value: fee } : null,
  ].filter((fact) => fact !== null);

  const hasDetails = page.modules.length > 0 || page.receives.length > 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <header className="text-center">
        <span className="section-label">{t(page.isOpen ? "open" : "closed")}</span>
        <h1 className="font-heading mx-auto mt-5 max-w-4xl text-3xl font-extrabold leading-tight text-white sm:text-5xl">
          {page.title}
        </h1>
        <GoldDivider className="mx-auto mt-5 max-w-xs" />
        {page.description ? (
          <p className="mx-auto mt-5 max-w-2xl whitespace-pre-line text-base leading-relaxed text-slate-300">{page.description}</p>
        ) : null}
        {page.isOpen ? (
          <a
            href="#register"
            className="gold-shimmer mt-7 inline-block rounded-lg bg-gold-gradient px-8 py-3 text-sm font-semibold text-[#0c1a33]"
          >
            {t("cta")}
          </a>
        ) : null}
      </header>

      {facts.length ? (
        <dl className="glass-panel mt-12 flex flex-wrap justify-around gap-6 rounded-2xl p-6 text-center">
          {facts.map((fact) => (
            <div key={fact.label} className="flex flex-col-reverse gap-1">
              <dt className="text-xs text-slate-400">{fact.label}</dt>
              <dd className="font-heading text-3xl font-bold text-[#ebd190]">{fact.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      <div className={hasDetails ? "mt-14 grid items-start gap-10 lg:grid-cols-2 lg:gap-14" : "mx-auto mt-14 max-w-2xl"}>
        <div className="space-y-10">
          {page.modules.length ? (
            <section>
              <h2 className="font-heading text-2xl font-bold text-white">{t("modulesTitle")}</h2>
              <ol className="mt-5 space-y-4">
                {page.modules.map((module, i) => (
                  <li key={i} className="flex items-start gap-4">
                    <span className="font-heading flex size-11 shrink-0 items-center justify-center rounded-xl border border-[#c4854a]/40 bg-[#c4854a]/15 font-bold text-[#ebd190]" aria-hidden>
                      {i + 1}
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-white">{module.title}</h3>
                      {module.text ? <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-400">{module.text}</p> : null}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          {page.receives.length ? (
            <section>
              <h2 className="font-heading text-2xl font-bold text-white">{t("receiveTitle")}</h2>
              <ul className="mt-5 space-y-3">
                {page.receives.map((line, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm leading-relaxed text-slate-300">
                    <Check className="mt-0.5 size-4 shrink-0 text-[#c4854a]" aria-hidden />
                    {line}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <section id="register" className="scroll-mt-24">
          {page.isOpen ? (
            <>
              <h2 className="font-heading text-2xl font-bold text-white">{t("form.title")}</h2>
              <p className="mb-5 mt-2 text-sm text-slate-400">{t("form.subtitle")}</p>
              <RegistrationForm slug={page.slug} questions={page.questions} />
            </>
          ) : (
            <Notice title={t("closedTitle")} text={t("closedText")} link={t("contact")} />
          )}
        </section>
      </div>

      <p className="mt-14 text-center text-xs text-slate-500">{t("legal")}</p>
    </div>
  );
}

function Notice({ title, text, link }: { title: string; text: string; link: string }) {
  return (
    <div className="glass-panel rounded-2xl p-8 text-center">
      <h2 className="font-heading text-2xl font-bold text-white">{title}</h2>
      <p className="mt-3 text-sm leading-relaxed text-slate-300">{text}</p>
      <a href="/contact" className="mt-6 inline-block rounded-xl border border-[#c4854a]/40 bg-[#c4854a]/10 px-5 py-2.5 text-sm font-bold text-[#ebd190] hover:bg-[#c4854a]/20">
        {link}
      </a>
    </div>
  );
}

// The system did not answer: the page exists, so it is not a 404.
export function RegistrationUnavailable() {
  const t = useTranslations("registration");
  return (
    <div className="mx-auto max-w-xl px-4 py-24">
      <Notice title={t("unavailableTitle")} text={t("unavailableText")} link={t("contact")} />
    </div>
  );
}
