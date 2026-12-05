import type { LucideIcon } from "lucide-react";
import { Award, BadgeCheck, BookOpen, Building2, FileText, Newspaper, ScrollText, ShieldCheck, Stamp, UserCog, Users } from "lucide-react";

// The dashboard's sections (design system Sidebar), each shown only to holders of a backend permission it needs.
// Only sections whose backend exists are listed; contracts, reports, website content and the inbox join as their
// backends are built.
export type Section = { id: string; href: string; icon: LucideIcon; anyOf: string[] };

export const sections: Section[] = [
  { id: "approvals", href: "/approvals", icon: Stamp, anyOf: ["certificates.approve", "payments.confirm"] },
  { id: "certificates", href: "/certificates", icon: Award, anyOf: ["certificates.view"] },
  { id: "documents", href: "/documents", icon: FileText, anyOf: ["documents.view"] },
  { id: "badges", href: "/badges", icon: BadgeCheck, anyOf: ["badges.view"] },
  { id: "facilities", href: "/facilities", icon: Building2, anyOf: ["facilities.view"] },
  { id: "individuals", href: "/individuals", icon: Users, anyOf: ["people.view"] },
  { id: "programs", href: "/programs", icon: BookOpen, anyOf: ["programs.manage"] },
  { id: "journal", href: "/journal", icon: Newspaper, anyOf: ["magazine.edit"] },
  { id: "quality", href: "/quality", icon: ShieldCheck, anyOf: ["quality.view"] },
  { id: "audit", href: "/audit", icon: ScrollText, anyOf: ["audit.view"] },
  { id: "users", href: "/users", icon: UserCog, anyOf: ["users.manage"] },
];

export const visibleSections = (permissions: readonly string[]) =>
  sections.filter((s) => s.anyOf.some((p) => permissions.includes(p)));
