import type { Department, PortalFinding, PortalHome } from "@/lib/portal";
import { canOpen } from "@/lib/portal";
import { titled } from "@/lib/metadata";
import { portalFor, portalGet } from "@/lib/server/portal";

import { FindingsView } from "./view";

export const generateMetadata = titled("portal.nav", "findings");

export default async function FindingsPage({ searchParams }: { searchParams: Promise<{ open?: string }> }) {
  const portal = await portalFor("findings");
  const [findings, departments, home, { open }] = await Promise.all([portalGet<PortalFinding[]>("findings"), portalGet<Department[]>("departments"), canOpen(portal, "home") ? portalGet<PortalHome>("home") : null, searchParams]);
  return <FindingsView key={open} role={portal.role} findings={findings} departments={departments} months={home?.findingMonths} open={open} />;
}
