import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";

import { AuthCard } from "@/components/auth-card";
import { PortalShell } from "@/components/portal/shell";
import { canOpen, type PortalHome } from "@/lib/portal";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";

import { SignOutButton } from "../(app)/sign-out/sign-out-button";
import "./portal.css";

export async function generateMetadata(): Promise<Metadata> {
  const name = (await getTranslations("portal"))("by");
  return { title: { default: name, template: `%s · ${name}` } };
}

// The facility portal. Its accounts belong to a facility and hold no staff permission; staff have the dashboard.
export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const me = await currentUser();
  if (!me.portal) redirect("/");
  if (me.twoFactorRequired && !me.twoFactorEnabled) redirect("/two-factor");
  if (!me.portal.open) {
    const t = await getTranslations("portal.closed");
    return <AuthCard title={t("title")} sub={t("sub", { facility: me.portal.facility })}><SignOutButton /></AuthCard>;
  }
  const home = canOpen(me.portal.role, "home") ? (await backendGet<PortalHome>("portal/home")).data : null;
  return (
    <PortalShell portal={me.portal} user={{ name: me.fullName, email: me.email }} tasks={home?.tasks ?? []} openFindings={home?.openFindings ?? 0}>
      {children}
    </PortalShell>
  );
}
