import { BookOpen, Clock, Compass, GraduationCap, Layers, MapPin, Monitor, MonitorPlay, Wrench } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { unoptimisedImage, type ProgramCard as Card, type SiteCategory } from "@/lib/programs";

// The home page's compact version of the same card, drawing the same rules: hours when the catalogue recorded them, no
// duration at all when it did not, and no price anywhere. It is a separate file only because the home page's row of
// four is narrower than the catalogue's grid.

const categoryColors: Record<SiteCategory, string> = {
  diploma: "#1a56db",
  short: "#c4854a",
  elearning: "#0d9488",
  leadership: "#7c3aed",
  engineering: "#d97706",
};

const categoryMarks: Record<SiteCategory, typeof BookOpen> = {
  diploma: GraduationCap,
  short: BookOpen,
  elearning: MonitorPlay,
  leadership: Compass,
  engineering: Wrench,
};

export type FeaturedLabels = {
  category: string;
  delivery: string;
  level: string | null;
  hours: string | null;
  link: string;
};

export function FeaturedCard({ card, labels }: { card: Card; labels: FeaturedLabels }) {
  const accent = categoryColors[card.category];
  const Mark = categoryMarks[card.category];

  return (
    <article className="glass-card group flex h-full flex-col overflow-hidden">
      <div className="relative aspect-[4/3] overflow-hidden">
        {card.image ? (
          <Image
            src={card.image}
            unoptimized={unoptimisedImage(card.image)}
            alt={card.title}
            fill
            className="object-cover transition duration-700 group-hover:scale-110"
            sizes="(max-width: 640px) 100vw, 25vw"
          />
        ) : (
          <div
            className="absolute inset-0"
            style={{ background: `radial-gradient(120% 120% at 15% 0%, ${accent}40 0%, #0c2c59 45%, #08203f 100%)` }}
          >
            <div
              aria-hidden
              className="absolute inset-0 opacity-[0.06]"
              style={{ backgroundImage: "repeating-linear-gradient(135deg, #ebd190 0 1px, transparent 1px 16px)" }}
            />
            <div className="absolute inset-0 flex items-center justify-center">
              <Mark
                aria-hidden
                className="size-14 text-[#ebd190]/25 transition duration-700 group-hover:text-[#ebd190]/35"
                strokeWidth={1}
              />
            </div>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0c2c59] via-[#0c2c59]/30 to-transparent" />
        <span
          className="absolute start-3 top-3 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider backdrop-blur-sm"
          style={{ borderColor: `${accent}60`, color: accent, background: "rgba(12,44,89,0.85)" }}
        >
          {labels.category}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <h3 className="font-heading text-base font-bold leading-snug text-white group-hover:text-[#ebd190]">
          {card.title}
        </h3>
        {card.description ? (
          <p className="line-clamp-2 text-xs leading-relaxed text-slate-400">{card.description}</p>
        ) : null}

        <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-white/10 pt-3 text-[11px] text-slate-400">
          {labels.hours ? (
            <span className="flex items-center gap-1">
              <Clock className="size-3 text-[#c4854a]" aria-hidden />
              {labels.hours}
            </span>
          ) : null}
          <span className="flex items-center gap-1">
            {card.delivery === "onsite" ? (
              <MapPin className="size-3 text-[#c4854a]" aria-hidden />
            ) : (
              <Monitor className="size-3 text-[#c4854a]" aria-hidden />
            )}
            {labels.delivery}
          </span>
          {labels.level ? (
            <span className="flex items-center gap-1">
              <Layers className="size-3 text-[#c4854a]" aria-hidden />
              {labels.level}
            </span>
          ) : null}
        </div>

        <Link href="/programs" className="mt-1 flex items-center gap-1 text-sm font-semibold text-[#ebd190] hover:underline">
          {labels.link}
          <span aria-hidden className="rtl:rotate-180">
            →
          </span>
        </Link>
      </div>
    </article>
  );
}
