import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { Shell } from "@/components/shell";
import { currentUser } from "@/lib/server/current-user";
import { waitingFor } from "@/lib/server/waiting";
import { getTranslations } from "next-intl/server";
import { THEME_COOKIE, defaultTheme, isTheme } from "@/lib/theme";

// The dashboard: the prototype's shell (navy sidebar on the start side, right in Arabic; the header card above the page).
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await currentUser();
  const theme = (await cookies()).get(THEME_COOKIE)?.value;

  // The backend lets such a session do nothing but enrol; send it straight there.
  if (me.twoFactorRequired && !me.twoFactorEnabled) redirect("/two-factor");

  const [waiting, t] = await Promise.all([waitingFor(), getTranslations("home")]);
  const notes = [
    waiting.docs ? { label: t("waitingDocs"), count: waiting.docs.count, href: waiting.docs.href } : null,
    waiting.transfers ? { label: t("waitingTransfers"), count: waiting.transfers.count, href: waiting.transfers.href } : null,
  ].filter((x) => x !== null);

  return (
    <Shell waiting={notes} permissions={me.permissions} theme={isTheme(theme) ? theme : defaultTheme} user={{ name: me.fullName, email: me.email, role: me.roleDisplayName ?? "" }}>
      {children}
    </Shell>
  );
}
