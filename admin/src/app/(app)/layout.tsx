import { redirect } from "next/navigation";

import { Sidebar } from "@/components/sidebar";
import { LanguageSwitch } from "@/components/language-switch";
import { AccountMenu } from "@/components/account-menu";
import { ThemeSwitch } from "@/components/theme-switch";
import { TopSearch } from "@/components/top-search";
import { NotificationsMenu } from "@/components/notifications-menu";
import { DemoBadge } from "@/components/demo-badge";
import { currentUser } from "@/lib/server/current-user";
import { backendGet } from "@/lib/server/backend";
import { THEME_COOKIE, defaultTheme, isTheme } from "@/lib/theme";
import { cookies } from "next/headers";

// The dashboard: navy sidebar on the start side (right in Arabic), the working surface beside it.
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
    <div className="flex min-h-screen">
      <Sidebar permissions={me.permissions} counts={{ approvals: approvals?.data?.totalItems ?? 0 }} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center gap-3 border-b border-line bg-header px-6">
          <TopSearch permissions={me.permissions} />
          <div className="ms-auto flex items-center gap-2">
            <DemoBadge />
            <NotificationsMenu permissions={me.permissions} approvals={approvals?.data?.totalItems ?? 0} />
            <ThemeSwitch theme={isTheme(theme) ? theme : defaultTheme} />
            <LanguageSwitch />
            <AccountMenu name={me.fullName} role={me.roleDisplayName ?? ""} />
          </div>
        </header>
        <main className="flex-1 px-4 py-8 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
