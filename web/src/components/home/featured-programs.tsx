"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { FeaturedCard } from "@/components/programs/featured-card";
import { buttonVariants } from "@/components/ui/button";
import { GoldDivider } from "@/components/ui/gold-divider";
import { FadeIn, StaggerContainer, StaggerItem } from "@/components/ui/motion";
import { featuredCards, type Catalogue, type SiteCategory } from "@/lib/programs";
import { cn } from "@/lib/utils";
import { useLanguageStore } from "@/stores/useLanguageStore";

// The home page's four programs, drawn from the same catalogue as the programs page. Nothing here carries its own
// list: the four are the head of the catalogue the API answered with, so the two pages cannot show the same program
// with two different durations. If the catalogue is empty or did not answer, the section says so instead of falling
// back to a list of its own.

const categoryLabelKey: Record<SiteCategory, string> = {
  diploma: "categoryDiploma",
  short: "categoryShort",
  elearning: "categoryElearning",
  leadership: "categoryLeadership",
  engineering: "categoryEngineering",
};

const deliveryLabelKey = { onsite: "modeOnsite", online: "modeOnline", blended: "modeBlended" } as const;
const levelLabelKey = { basic: "levelBasic", intermediate: "levelIntermediate", advanced: "levelAdvanced" } as const;

export function FeaturedPrograms({ catalogue }: { catalogue: Catalogue | null }) {
  const t = useTranslations("home");
  const tProg = useTranslations("programs");
  const tSec = useTranslations("sections");
  const locale = useLanguageStore((s) => s.locale);

  const featured = catalogue ? featuredCards(catalogue, locale) : [];

  return (
    <section className="relative border-y border-[#c4854a]/15 py-20">
      <div className="pointer-events-none absolute inset-0" style={{ background: "rgba(12,44,89,0.5)" }} aria-hidden />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeIn className="mb-12">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="section-label mb-4">{tSec("ourOfferings")}</span>
              <h2 className="font-heading mt-4 text-3xl font-bold text-white sm:text-4xl lg:text-5xl">
                {t("programsTitle")}
              </h2>
              <p className="mt-3 max-w-xl text-sm text-slate-400">{t("programsSubtitle")}</p>
              <GoldDivider className="mt-5 max-w-xs" />
            </div>
            <Link
              href="/programs"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "shrink-0 border-[#c4854a]/40 bg-white/5 text-[#ebd190] hover:bg-white/10"
              )}
            >
              {t("programsCta")}
              <ArrowRight className="ms-1.5 size-3.5 rtl:rotate-180" aria-hidden />
            </Link>
          </div>
        </FadeIn>

        {featured.length === 0 ? (
          <p className="rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center text-sm text-slate-400">
            {catalogue ? tProg("empty") : tProg("unavailableBody")}
          </p>
        ) : (
          <StaggerContainer className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {featured.map((card) => (
              <StaggerItem key={card.code}>
                <FeaturedCard
                  card={card}
                  labels={{
                    category: tProg(categoryLabelKey[card.category]),
                    delivery: tProg(deliveryLabelKey[card.delivery]),
                    level: card.level ? tProg(levelLabelKey[card.level]) : null,
                    hours: card.hours === null ? null : tProg("hoursCount", { hours: card.hours }),
                    link: tProg("learnMore"),
                  }}
                />
              </StaggerItem>
            ))}
          </StaggerContainer>
        )}
      </div>
    </section>
  );
}
