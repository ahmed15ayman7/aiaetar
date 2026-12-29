import type { Department, FacilityAccount, PortalAccess } from "@/lib/portal";
import { titled } from "@/lib/metadata";
import { portalFor, portalGet } from "@/lib/server/portal";

import { UsersView } from "./view";

export const generateMetadata = titled("portal.nav", "users");

export default async function UsersPage() {
  await portalFor("users");
  const [users, departments, access] = await Promise.all([portalGet<FacilityAccount[]>("users"), portalGet<Department[]>("departments"), portalGet<PortalAccess>("access")]);
  return <UsersView users={users} departments={departments} access={access} />;
}
