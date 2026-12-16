import { LogOut } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { currentUser } from "@/lib/server/current-user";

import { SignOutButton } from "./sign-out-button";

// The prototype's sign-out page ("Logout"): who is signed in, then confirm or go back.
export default async function SignOutPage() {
  const [t, me] = await Promise.all([getTranslations("auth"), currentUser()]);
  return (
    <div className="logout" style={{ paddingBlock: 32 }}>
      <div className="ai-card logout-card">
        <div className="lo-ic"><LogOut className="ai-icon ai-flip" aria-hidden /></div>
        <h1>{t("signOutTitle")}</h1>
        <p>{t("signOutHint")}</p>
        <div className="lo-who">
          <span className="av">{me.fullName.trim().charAt(0)}</span>
          <div><b>{me.fullName}</b><small className="ai-mono">{me.email}</small></div>
        </div>
        <SignOutButton />
      </div>
    </div>
  );
}
