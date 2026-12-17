"use client";

import { Filter, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";

import { ProgramCard } from "@/components/programs/program-card";
import { buttonVariants } from "@/components/ui/button";
import { GoldDivider } from "@/components/ui/gold-divider";
import { FadeIn, StaggerContainer, StaggerItem } from "@/components/ui/motion";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cardsFor, siteCategories, type Catalogue, type SiteCategory } from "@/lib/programs";
import { cn } from "@/lib/utils";
import { useLanguageStore } from "@/stores/useLanguageStore";

// The catalogue the page draws: every published program, filtered by the five buckets the institute publishes under.
// The programs come from the page (the server asked the API for both languages), so switching language re-labels the
// same cards instead of reloading them.

const categoryLabelKey: Record<SiteCategory, string> = {
  diploma: "categoryDiploma",
  short: "categoryShort",
  elearning: "categoryElearning",
  leadership: "categoryLeadership",
  engineering: "categoryEngineering",
};

const deliveryLabelKey = { onsite: "modeOnsite", online: "modeOnline", blended: "modeBlended" } as const;
const levelLabelKey = { basic: "levelBasic", intermediate: "levelIntermediate", advanced: "levelAdvanced" } as const;

function FilterPanel({
  active,
  onChange,
}: {
  active: SiteCategory | "all";
  onChange: (c: SiteCategory | "all") => void;
}) {
  const t = useTranslations("programs");
  return (
    <div className="space-y-3">
      <p className="font-heading text-sm font-bold uppercase tracking-widest text-[#ebd190]">{t("filterTitle")}</p>
      <div className="flex flex-col gap-2">
        {(["all", ...siteCategories] as const).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            className={cn(
              "rounded-xl border px-4 py-2.5 text-start text-sm font-medium transition-all",
              active === id
                ? "border-[#c4854a]/60 bg-[#c4854a]/15 text-[#ebd190] shadow-[0_0_12px_rgba(196,133,74,0.2)]"
                : "border-white/10 bg-white/5 text-slate-400 hover:border-[#c4854a]/30 hover:text-white"
            )}
          >
            {id === "all" ? t("all") : t(categoryLabelKey[id])}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ProgramsCatalog({ catalogue }: { catalogue: Catalogue }) {
  const t = useTranslations("programs");
  const [active, setActive] = useState<SiteCategory | "all">("all");
  const [open, setOpen] = useState(false);
  const locale = useLanguageStore((s) => s.locale);

  const filtered = useMemo(() => cardsFor(catalogue, locale, active), [catalogue, locale, active]);

  return (
    <div className="py-14">
      {/* Page header */}
      <div className="mx-auto max-w-7xl px-4 pb-12 text-center sm:px-6 lg:px-8">
        <FadeIn>
          <span className="section-label mb-5">{t("pageBadge")}</span>
          <h1 className="font-heading mt-5 text-4xl font-extrabold text-white sm:text-5xl">{t("title")}</h1>
          <p className="mx-auto mt-4 max-w-xl text-sm text-slate-400">{t("subtitle")}</p>
          <GoldDivider className="mx-auto mt-5 max-w-xs" />
        </FadeIn>
      </div>

      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 sm:px-6 lg:flex-row lg:px-8">
        {/* Desktop sidebar */}
        <aside className="hidden w-56 shrink-0 lg:block">
          <div className="sticky top-24 rounded-2xl border border-white/10 bg-white/[0.04] p-5">
            <FilterPanel active={active} onChange={setActive} />
          </div>
        </aside>

        {/* Content */}
        <div className="min-w-0 flex-1">
          {/* Mobile + count bar */}
          <div className="mb-6 flex items-center justify-between">
            <p className="text-sm text-slate-400">
              {t("count", { count: filtered.length })}
              {active !== "all" && (
                <button
                  type="button"
                  onClick={() => setActive("all")}
                  className="ms-2 inline-flex items-center gap-1 rounded-full border border-[#c4854a]/40 bg-[#c4854a]/10 px-2 py-0.5 text-xs text-[#ebd190] hover:bg-[#c4854a]/20"
                >
                  <X className="size-3" />
                  {t("clearFilters")}
                </button>
              )}
            </p>
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "border-[#c4854a]/40 bg-white/5 text-[#ebd190] lg:hidden"
                )}
              >
                <Filter className="me-1.5 size-4" />
                {t("filterTitle")}
              </SheetTrigger>
              <SheetContent side="left" className="w-64 border-[#c4854a]/20 bg-[#0c2c59] text-white">
                <SheetHeader>
                  <SheetTitle className="text-[#ebd190]">{t("title")}</SheetTitle>
                </SheetHeader>
                <div className="mt-6">
                  <FilterPanel
                    active={active}
                    onChange={(c) => {
                      setActive(c);
                      setOpen(false);
                    }}
                  />
                </div>
              </SheetContent>
            </Sheet>
          </div>

          {filtered.length === 0 ? (
            <p className="rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center text-sm text-slate-400">
              {t("empty")}
            </p>
          ) : (
            <StaggerContainer className="grid gap-6 sm:grid-cols-2">
              {filtered.map((card) => (
                <StaggerItem key={card.code}>
                  <ProgramCard
                    card={card}
                    labels={{
                      category: t(categoryLabelKey[card.category]),
                      delivery: t(deliveryLabelKey[card.delivery]),
                      level: card.level ? t(levelLabelKey[card.level]) : null,
                      hours: card.hours === null ? null : t("hoursCount", { hours: card.hours }),
                      apply: t("applyNow"),
                      learnMore: t("learnMore"),
                    }}
                  />
                </StaggerItem>
              ))}
            </StaggerContainer>
          )}
        </div>
      </div>
    </div>
  );
}
