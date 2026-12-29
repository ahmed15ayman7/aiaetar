import type { Paged, FacilityRequest, PortalBadges } from "@/lib/portal";
import { canOpen } from "@/lib/portal";
import { titled } from "@/lib/metadata";
import { portalFor, portalGet } from "@/lib/server/portal";

import { BadgesView } from "./view";

export const generateMetadata = titled("portal.nav", "badges");

export default async function BadgesPage() {
  const portal = await portalFor("badges");
  const [data, requests] = await Promise.all([portalGet<PortalBadges>("badges"), canOpen(portal, "requests") ? portalGet<Paged<FacilityRequest>>("requests?pageSize=50") : null]);
  const waiting = (requests?.items ?? []).filter((r) => r.kind === "BadgeRenewal" && r.status !== "Done").map((r) => r.title);
  return <BadgesView facility={portal.facility} data={data} waiting={waiting} />;
}
