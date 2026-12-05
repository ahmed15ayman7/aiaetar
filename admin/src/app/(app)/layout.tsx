import { redirect } from "next/navigation";

import { Sidebar } from "@/components/sidebar";
import { LanguageSwitch } from "@/components/language-switch";
import { AccountMenu } from "@/components/account-menu";
import { ThemeSwitch } from "@/components/theme-switch";
import { currentUser } from "@/lib/server/current-user";
import { THEME_COOKIE, defaultTheme, isTheme } from "@/lib/theme";
import { cookies } from "next/headers";

// The dashboard: navy sidebar on the start side (right in Arabic), the working surface beside it.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await currentUser();
  const theme = (await cookies()).get(THEME_COOKIE)?.value;

  // The backend lets such a session do nothing but enrol; send it straight there.
  if (me.twoFactorRequired && !me.twoFactorEnabled) redirect("/two-factor");

  return (
    <div className="flex min-h-screen">
      <Sidebar permissions={me.permissions} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-end gap-3 border-b border-line bg-header px-6">
          <ThemeSwitch theme={isTheme(theme) ? theme : defaultTheme} />
          <LanguageSwitch />
          <AccountMenu name={me.fullName} role={me.roleDisplayName ?? ""} />
        </header>
        <main className="flex-1 px-4 py-8 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
