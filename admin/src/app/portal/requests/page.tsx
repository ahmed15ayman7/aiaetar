import { canOpen, requestKinds, type Department, type FacilityRequest, type Paged, type PortalTraining, type Unanswered } from "@/lib/portal";
import { pageNumber } from "@/lib/format";
import { titled } from "@/lib/metadata";
import { portalFor, portalGet } from "@/lib/server/portal";

import { RequestsView } from "./view";

export const generateMetadata = titled("portal.nav", "requests");

export default async function RequestsPage({ searchParams }: { searchParams: Promise<{ new?: string; page?: string }> }) {
  const portal = await portalFor("requests");
  const { new: asked, page } = await searchParams;
  const kind = requestKinds.find((k) => k === asked);
  const [requests, training, departments, unanswered] = await Promise.all([
    portalGet<Paged<FacilityRequest>>(`requests?pageIndex=${pageNumber(page)}&pageSize=20`),
    canOpen(portal, "training") ? portalGet<PortalTraining>("training") : null,
    portalGet<Department[]>("departments"),
    kind === "ManualAddition" ? portalGet<Unanswered[]>("manual/unanswered") : [],
  ]);
  return <RequestsView key={kind} requests={requests} programs={[...new Set(training?.cohorts.map((c) => c.program))]} departments={departments.map((d) => d.name)} questions={unanswered.map((q) => q.question)} kind={kind} />;
}
