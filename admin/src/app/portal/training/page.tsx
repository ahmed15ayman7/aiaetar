import type { Department, PortalTraining } from "@/lib/portal";
import { titled } from "@/lib/metadata";
import { portalFor, portalGet } from "@/lib/server/portal";

import { TrainingView } from "./view";

export const generateMetadata = titled("portal.nav", "training");

export default async function TrainingPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const portal = await portalFor("training");
  const [training, departments, { q }] = await Promise.all([
    portalGet<PortalTraining>("training"),
    portal.role === "Employee" ? [] : portalGet<Department[]>("departments"),
    searchParams,
  ]);
  return <TrainingView key={q} role={portal.role} training={training} departments={departments} search={q ?? ""} />;
}
