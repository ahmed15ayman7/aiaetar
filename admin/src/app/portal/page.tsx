import { redirect } from "next/navigation";

import type { PortalHome, PortalBadges } from "@/lib/portal";
import { canOpen, manages } from "@/lib/portal";
import { titled } from "@/lib/metadata";
import { currentUser } from "@/lib/server/current-user";
import { portalFor, portalGet } from "@/lib/server/portal";

import { HomeView } from "./home-view";

export const generateMetadata = titled("portal.nav", "home");

export default async function PortalHomePage() {
  const me = await currentUser();
  // An employee has no standing to look at; their page is the assistant.
  if (me.portal && !canOpen(me.portal.role, "home")) redirect("/portal/assistant");
  const portal = await portalFor("home");
  const [home, badges] = await Promise.all([portalGet<PortalHome>("home"), manages(portal.role) ? portalGet<PortalBadges>("badges") : null]);
  return <HomeView portal={portal} home={home} badges={badges?.badges ?? []} />;
}
