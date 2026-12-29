import type { PortalReadiness } from "@/lib/portal";
import { titled } from "@/lib/metadata";
import { portalFor, portalGet } from "@/lib/server/portal";

import { ReadinessView } from "./view";

export const generateMetadata = titled("portal.nav", "readiness");

export default async function ReadinessPage() {
  await portalFor("readiness");
  return <ReadinessView data={await portalGet<PortalReadiness>("readiness")} />;
}
