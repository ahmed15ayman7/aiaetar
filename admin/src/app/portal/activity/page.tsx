import type { Paged, PortalActivity } from "@/lib/portal";
import { pageNumber } from "@/lib/format";
import { titled } from "@/lib/metadata";
import { portalFor, portalGet } from "@/lib/server/portal";

import { ActivityView } from "./view";

export const generateMetadata = titled("portal.nav", "activity");

export default async function ActivityPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await portalFor("activity");
  const { page } = await searchParams;
  return <ActivityView activity={await portalGet<Paged<PortalActivity>>(`activity?pageIndex=${pageNumber(page)}&pageSize=30`)} />;
}
