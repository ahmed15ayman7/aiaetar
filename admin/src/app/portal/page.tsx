import { redirect } from "next/navigation";

import type { PortalHome, PortalBadges } from "@/lib/portal";
import { canOpen, portalHref } from "@/lib/portal";
import { titled } from "@/lib/metadata";
import { currentUser } from "@/lib/server/current-user";
import { portalFor, portalGet } from "@/lib/server/portal";

import { HomeView } from "./home-view";

export const generateMetadata = titled("portal.nav", "home");

export default async function PortalHomePage() {
  const me = await currentUser();
  // Without home (an employee, by default) the portal opens on the first page they have.
  if (me.portal && !canOpen(me.portal, "home")) redirect(portalHref(me.portal.sections[0]));
  const portal = await portalFor("home");
  const [home, badges] = await Promise.all([portalGet<PortalHome>("home"), canOpen(portal, "badges") ? portalGet<PortalBadges>("badges") : null]);
  return <HomeView portal={portal} home={home} badges={badges?.badges ?? []} />;
}
