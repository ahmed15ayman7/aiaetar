import type { LucideIcon } from "lucide-react";
import { Award, Bot, BadgeCheck, BookOpen, Building2, ChartColumn, ClipboardCheck, ClipboardList, FileText, FolderOpen, Inbox, GraduationCap, Presentation, UserRound, MessageSquareWarning, Newspaper, Receipt, ScrollText, Settings, ShieldAlert, ShieldCheck, Stamp, Trash2, UserCog, Users, Wallet } from "lucide-react";

// The dashboard's sections (design system Sidebar), each shown only to holders of a backend permission it needs.
// Only sections whose backend exists are listed; contracts, reports, website content and the inbox join as their
// backends are built.
// `group` is the heading a section sits under, `parent` the department page it opens from, and `count` names the number
// the sidebar shows beside it.
export type Section = { id: string; href: string; icon: LucideIcon; anyOf: string[]; count?: "approvals"; group?: "departments" | "followUp" | "management"; parent?: string };

const section = (group: Section["group"], parent?: string) => (id: string, href: string, icon: LucideIcon, ...anyOf: string[]): Section => ({ id, href, icon, anyOf, group, parent });
const department = section("departments");
const quality = section("departments", "departmentQuality");
const training = section("departments", "departmentTraining");
const followUp = section("followUp");
const management = section("management");

export const sections: Section[] = [
  { id: "approvals", href: "/approvals", icon: Stamp, anyOf: ["certificates.approve", "payments.confirm"], count: "approvals" },
  department("departmentQuality", "/departments/quality", ShieldCheck, "quality.view"),
  quality("facilities", "/facilities", Building2, "facilities.view"),
  quality("facilityRequests", "/facility-requests", Inbox, "facilities.view"),
  quality("assessments", "/assessments", ClipboardCheck, "quality.view"),
  quality("findings", "/findings", ShieldAlert, "quality.view"),
  quality("badges", "/badges", BadgeCheck, "badges.view"),
  quality("documents", "/documents", FileText, "documents.view"),
  quality("quality", "/quality", MessageSquareWarning, "quality.view"),
  quality("library", "/library", FolderOpen, "quality.view"),
  department("departmentTraining", "/departments/training", GraduationCap, "people.view"),
  training("programs", "/programs", BookOpen, "programs.manage"),
  training("registrations", "/registrations", ClipboardList, "programs.manage"),
  training("individuals", "/individuals", Users, "people.view"),
  training("certificates", "/certificates", Award, "certificates.view"),
  training("payments", "/payments", Wallet, "people.view"),
  followUp("reports", "/reports", ChartColumn, "reports.view"),
  followUp("journal", "/journal", Newspaper, "magazine.edit"),
  management("expenses", "/expenses", Receipt, "payments.confirm"),
  management("users", "/users", UserCog, "users.manage"),
  management("assistant", "/assistant", Bot, "assistant.manage"),
  management("audit", "/audit", ScrollText, "audit.view"),
  management("trainers", "/trainers", Presentation, "content.manage"),
  management("team", "/team", UserRound, "content.manage"),
  management("settings", "/settings", Settings, "settings.manage"),
  management("recycleBin", "/recycle-bin", Trash2, "records.recycle-bin"),
];

export const visibleSections = (permissions: readonly string[]) =>
  sections.filter((s) => s.anyOf.some((p) => permissions.includes(p)));

// The sidebar's rows. A section whose department page this person can't open stands on its own, never hidden behind it.
export function sidebar(permissions: readonly string[]) {
  const visible = visibleSections(permissions);
  const has = (id?: string) => visible.some((s) => s.id === id);
  return visible.filter((s) => !has(s.parent)).map((s) => ({ ...s, children: visible.filter((c) => c.parent === s.id) }));
}
