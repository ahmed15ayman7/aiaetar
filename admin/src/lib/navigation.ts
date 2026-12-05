import type { LucideIcon } from "lucide-react";
import { Award, BadgeCheck, BookOpen, Building2, ChartColumn, FileText, FolderOpen, Newspaper, Receipt, ScrollText, Settings, ShieldCheck, Stamp, UserCog, Users, Wallet } from "lucide-react";

// The dashboard's sections (design system Sidebar), each shown only to holders of a backend permission it needs.
// Only sections whose backend exists are listed; contracts, reports, website content and the inbox join as their
// backends are built.
// Order follows the walkthrough's sidebar; `count` names the number the sidebar shows beside a section.
export type Section = { id: string; href: string; icon: LucideIcon; anyOf: string[]; count?: "approvals" };

export const sections: Section[] = [
  { id: "individuals", href: "/individuals", icon: Users, anyOf: ["people.view"] },
  { id: "facilities", href: "/facilities", icon: Building2, anyOf: ["facilities.view"] },
  { id: "programs", href: "/programs", icon: BookOpen, anyOf: ["programs.manage"] },
  { id: "certificates", href: "/certificates", icon: Award, anyOf: ["certificates.view"], count: "approvals" },
  { id: "documents", href: "/documents", icon: FileText, anyOf: ["documents.view"] },
  { id: "badges", href: "/badges", icon: BadgeCheck, anyOf: ["badges.view"] },
  { id: "approvals", href: "/approvals", icon: Stamp, anyOf: ["certificates.approve", "payments.confirm"] },
  { id: "quality", href: "/quality", icon: ShieldCheck, anyOf: ["quality.view"] },
  { id: "journal", href: "/journal", icon: Newspaper, anyOf: ["magazine.edit"] },
  { id: "reports", href: "/reports", icon: ChartColumn, anyOf: ["audit.view", "certificates.view"] },
  { id: "payments", href: "/payments", icon: Wallet, anyOf: ["payments.confirm", "certificates.view"] },
  { id: "expenses", href: "/expenses", icon: Receipt, anyOf: ["payments.confirm", "audit.view"] },
  { id: "library", href: "/library", icon: FolderOpen, anyOf: ["quality.view", "audit.view"] },
  { id: "audit", href: "/audit", icon: ScrollText, anyOf: ["audit.view"] },
  { id: "users", href: "/users", icon: UserCog, anyOf: ["users.manage"] },
  { id: "settings", href: "/settings", icon: Settings, anyOf: ["users.manage"] },
];

export const visibleSections = (permissions: readonly string[]) =>
  sections.filter((s) => s.anyOf.some((p) => permissions.includes(p)));
