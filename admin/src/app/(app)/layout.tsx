import { redirect } from "next/navigation";

import { Shell } from "@/components/shell";
import { currentUser } from "@/lib/server/current-user";

// The dashboard: the prototype's shell (navy sidebar on the start side, right in Arabic; the header card above the page).
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await currentUser();

  // The backend lets such a session do nothing but enrol; send it straight there.
  if (me.twoFactorRequired && !me.twoFactorEnabled) redirect("/two-factor");

  return (
    <Shell permissions={me.permissions} user={{ name: me.fullName, email: me.email, role: me.roleDisplayName ?? "" }}>
      {children}
    </Shell>
  );
}
