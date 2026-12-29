import type { Department, PortalDetails } from "@/lib/portal";
import { titled } from "@/lib/metadata";
import { portalFor, portalGet } from "@/lib/server/portal";

import { FacilityView } from "./view";

export const generateMetadata = titled("portal.nav", "facility");

export default async function FacilityPage() {
  await portalFor("facility");
  const [facility, departments] = await Promise.all([portalGet<PortalDetails>("facility"), portalGet<Department[]>("departments")]);
  return <FacilityView facility={facility} departments={departments} />;
}
