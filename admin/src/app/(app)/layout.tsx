import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { DemoBadge } from "@/components/demo-badge";
import { NotificationsMenu } from "@/components/notifications-menu";
import { Shell } from "@/components/shell";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { THEME_COOKIE, defaultTheme, isTheme } from "@/lib/theme";

// The dashboard: the prototype's shell (navy sidebar on the start side, right in Arabic; the header card above the page).
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await currentUser();
  const theme = (await cookies()).get(THEME_COOKIE)?.value;
  // The walkthrough's count badge on الشهادات: documents waiting for this user's approval.
  const approvals = me.permissions.includes("certificates.approve")
    ? await backendGet<{ totalItems: number }>("certificates/approvals?pageSize=1")
    : null;

  // The backend lets such a session do nothing but enrol; send it straight there.
  if (me.twoFactorRequired && !me.twoFactorEnabled) redirect("/two-factor");

  return (
    <Shell
      permissions={me.permissions}
      theme={isTheme(theme) ? theme : defaultTheme}
      user={{ name: me.fullName, email: me.email, role: me.roleDisplayName ?? "" }}
      counts={{ approvals: approvals?.data?.totalItems ?? 0 }}
      demo={<DemoBadge />}
      bell={<NotificationsMenu permissions={me.permissions} approvals={approvals?.data?.totalItems ?? 0} />}
    >
      {children}
    </Shell>
  );
}
