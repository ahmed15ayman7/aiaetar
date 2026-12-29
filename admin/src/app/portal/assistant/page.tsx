import type { Unanswered } from "@/lib/portal";
import { canOpen } from "@/lib/portal";
import { titled } from "@/lib/metadata";
import { portalFor, portalGet } from "@/lib/server/portal";

import type { Manuals } from "../../(app)/facilities/[id]/manual-section";
import { AssistantView } from "./view";

export const generateMetadata = titled("portal.nav", "assistant");

export default async function AssistantPage() {
  const portal = await portalFor("assistant");
  const [manuals, unanswered] = await Promise.all([portalGet<Manuals>("manual"), canOpen(portal, "requests") ? portalGet<Unanswered[]>("manual/unanswered") : null]);
  return <AssistantView facility={portal.facility} ready={Boolean(manuals.current)} unanswered={unanswered} />;
}
