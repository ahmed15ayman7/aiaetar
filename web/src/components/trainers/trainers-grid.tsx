"use client";

import { useTranslations } from "next-intl";

import { GoldDivider } from "@/components/ui/gold-divider";
import { FadeIn, StaggerContainer, StaggerItem } from "@/components/ui/motion";
import type { Trainer } from "@/lib/trainers";
import { useLanguageStore } from "@/stores/useLanguageStore";

// The faculty page, from the system's published profiles. The site keeps no copy of its own: a title changed in the
// dashboard is what this page shows on the next visit.
export function TrainersGrid({ trainers }: { trainers: Trainer[] }) {
  const t = useTranslations("trainers");
  const locale = useLanguageStore((s) => s.locale);

  return (
    <div className="py-16">
      <div className="mx-auto max-w-7xl px-4 pb-14 text-center sm:px-6 lg:px-8">
        <FadeIn>
          <span className="section-label mb-5">{t("pageBadge")}</span>
          <h1 className="font-heading mt-5 text-4xl font-extrabold text-white sm:text-5xl">{t("title")}</h1>
          <GoldDivider className="mx-auto mt-5 max-w-xs" />
          <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-slate-300">{t("subtitle")}</p>
        </FadeIn>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <StaggerContainer className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {trainers.map((trainer) => {
            const name = (locale === "ar" ? trainer.fullNameAr : trainer.fullName) || trainer.fullName;
            const title = (locale === "ar" ? trainer.titleAr : trainer.title) || trainer.title;
            const bio = (locale === "ar" ? trainer.bioAr : trainer.bio) || trainer.bio;

            return (
              <StaggerItem key={trainer.id}>
                <article className="glass-card group flex h-full flex-col overflow-hidden">
                  <div className="relative aspect-[4/3] overflow-hidden bg-[#0b2d5a]">
                    {trainer.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={trainer.photoUrl}
                        alt={name}
                        className="size-full object-cover transition duration-700 group-hover:scale-110"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex size-full items-center justify-center font-heading text-4xl font-extrabold text-[#c4854a]">
                        {name.trim().charAt(0)}
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0c2c59] via-transparent to-transparent" />
                  </div>

                  <div className="flex flex-1 flex-col gap-3 p-5">
                    <div>
                      <h2 className="font-heading text-lg font-bold text-white" dir="auto">{name}</h2>
                      {title ? <p className="text-sm text-[#c4854a]" dir="auto">{title}</p> : null}
                    </div>
                    {bio ? <p className="text-sm leading-relaxed text-slate-400" dir="auto">{bio}</p> : null}
                  </div>
                </article>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      </div>
    </div>
  );
}
