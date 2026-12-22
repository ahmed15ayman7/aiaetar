import { Award, BadgeCheck, BookPlus, Building2, CalendarClock, CalendarPlus, ClipboardCheck, FileUp, QrCode, ShieldAlert, Upload, UserPlus, Wallet } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

// Every shortcut the home and department pages offer, with the permission its page asks for.
export const actions = {
  certificate: { href: "/certificates/new", icon: Award, needs: "certificates.draft" },
  assessment: { href: "/assessments/new", icon: ClipboardCheck, needs: "quality.manage" },
  cohort: { href: "/programs", icon: CalendarPlus, needs: "programs.manage" },
  trainee: { href: "/individuals/new", icon: UserPlus, needs: "people.manage" },
  facility: { href: "/facilities/new", icon: Building2, needs: "facilities.manage" },
  verify: { href: "/certificates", icon: QrCode, needs: "certificates.view" },
  finding: { href: "/findings/new", icon: ShieldAlert, needs: "quality.manage" },
  badge: { href: "/badges/new", icon: BadgeCheck, needs: "badges.draft" },
  visit: { href: "/assessments", icon: CalendarClock, needs: "quality.manage" },
  document: { href: "/documents/new", icon: FileUp, needs: "documents.draft" },
  program: { href: "/programs/new", icon: BookPlus, needs: "programs.manage" },
  bulk: { href: "/certificates/bulk", icon: Upload, needs: "certificates.draft" },
  transfers: { href: "/approvals?tab=pay", icon: Wallet, needs: "payments.confirm" },
} as const;

export type ActionId = keyof typeof actions;

export const allowed = (ids: readonly ActionId[], permissions: readonly string[]) => ids.filter((id) => permissions.includes(actions[id].needs));

// The first two are the department's main work, so they wear the gold tile.
export function QuickActions({ ids, permissions, sub }: { ids: readonly ActionId[]; permissions: readonly string[]; sub: string }) {
  const t = useTranslations("quickActions");
  const shown = allowed(ids, permissions);
  if (!shown.length) return null;
  return (
    <section className="stack" style={{ gap: 12 }} aria-labelledby="quick-actions">
      <div className="sec-h"><h2 id="quick-actions">{t("title")}</h2><span>{sub}</span></div>
      <div className="qa-grid">
        {shown.map((id) => {
          const { href, icon: Icon } = actions[id];
          return (
            <Link key={id} href={href} className={`qa${ids.indexOf(id) < 2 ? " gold" : ""}`} style={{ textDecoration: "none" }}>
              <span className="ic"><Icon className="ai-icon" aria-hidden /></span><b>{t(`${id}.title`)}</b><span>{t(`${id}.sub`)}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
