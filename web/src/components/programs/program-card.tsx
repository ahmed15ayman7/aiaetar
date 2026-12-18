import {
  BookOpen,
  Clock,
  Compass,
  GraduationCap,
  Layers,
  MapPin,
  Monitor,
  MonitorPlay,
  Wrench,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { unoptimisedImage, type ProgramCard as Card, type SiteCategory } from "@/lib/programs";
import { cn } from "@/lib/utils";

// One program, as the catalogue draws it. The words arrive already resolved (the page owns the language), so this
// component only decides the shape of a card.
//
// Two things it deliberately never draws:
// - A duration it was not given. Hours are missing for most of the catalogue; a card without hours simply has no
//   duration, and nothing here can produce a zero, a dash or a guess.
// - A price. The card's data carries none, and the API's fee is dropped before it reaches this file.
//
// Seven of the fifty-eight programs have a photograph. The rest get the institute's own navy and gold instead of a
// placeholder picture: an image area the same height, with the bucket's mark, so the grid stays even and no card
// pretends to have a photo it does not have.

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

export type CardLabels = {
  category: string;
  delivery: string;
  level: string | null;
  hours: string | null;
  apply: string;
  learnMore: string;
};

export function ProgramCard({ card, labels }: { card: Card; labels: CardLabels }) {
  const accent = categoryColors[card.category];
  const Mark = categoryMarks[card.category];
  const online = card.delivery !== "onsite";

  return (
    <article className="glass-card group flex h-full flex-col overflow-hidden">
      {/* Image, or the institute's own colours where the catalogue has no photograph */}
      <div className="relative aspect-[16/9] overflow-hidden">
        {card.image ? (
          <Image
            src={card.image}
            unoptimized={unoptimisedImage(card.image)}
            alt={card.title}
            fill
            className="object-cover transition duration-700 group-hover:scale-110"
            sizes="(max-width: 640px) 100vw, 50vw"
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
                className="size-20 text-[#ebd190]/25 transition duration-700 group-hover:text-[#ebd190]/35"
                strokeWidth={1}
              />
            </div>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0c2c59] via-[#0c2c59]/30 to-transparent" />
        <span
          className="absolute start-3 top-3 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest backdrop-blur-sm"
          style={{ borderColor: `${accent}60`, color: accent, background: "rgba(12,44,89,0.85)" }}
        >
          {labels.category}
        </span>
        <span className="absolute end-3 top-3 flex items-center gap-1 rounded-full border border-white/20 bg-[#0c2c59]/70 px-2 py-0.5 text-[10px] text-white backdrop-blur-sm">
          {online ? <Monitor className="size-3" aria-hidden /> : <MapPin className="size-3" aria-hidden />}
          {labels.delivery}
        </span>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-3 p-6">
        <h2 className="font-heading text-xl font-bold text-white group-hover:text-[#ebd190]">{card.title}</h2>
        {card.description ? (
          <p className="text-sm leading-relaxed text-slate-400">{card.description}</p>
        ) : null}

        {labels.hours || labels.level ? (
          <div className="mt-auto flex flex-wrap gap-4 border-t border-white/10 pt-4 text-xs">
            {labels.hours ? (
              <span className="flex items-center gap-1.5 text-slate-400">
                <Clock className="size-3.5 text-[#c4854a]" aria-hidden />
                <span className="text-slate-300">{labels.hours}</span>
              </span>
            ) : null}
            {labels.level ? (
              <span className="flex items-center gap-1.5 text-slate-400">
                <Layers className="size-3.5 text-[#c4854a]" aria-hidden />
                <span className="text-slate-300">{labels.level}</span>
              </span>
            ) : null}
          </div>
        ) : (
          <div className="mt-auto" />
        )}

        <div className={cn("flex items-center justify-between", labels.hours || labels.level ? "" : "border-t border-white/10 pt-4")}>
          <Link href="/contact" className="flex items-center gap-1.5 text-sm font-bold text-[#ebd190] hover:underline">
            {labels.apply}
            <span aria-hidden className="rtl:rotate-180">
              →
            </span>
          </Link>
          <Link href="/contact" className="text-xs text-slate-500 hover:text-slate-300">
            {labels.learnMore}
          </Link>
        </div>
      </div>
    </article>
  );
}
