import type { PortalDocument } from "@/lib/portal";
import { titled } from "@/lib/metadata";
import { portalFor, portalGet } from "@/lib/server/portal";

import type { Manuals } from "../../(app)/facilities/[id]/manual-section";
import { GuidesView } from "./view";

export const generateMetadata = titled("portal.nav", "guides");

export default async function GuidesPage() {
  await portalFor("guides");
  const [manuals, documents] = await Promise.all([portalGet<Manuals>("manual"), portalGet<PortalDocument[]>("documents")]);
  const first = manuals.current ? await portalGet<{ number: number; text: string }>("manual/pages/1").catch(() => null) : null;
  return <GuidesView manual={manuals.current ?? null} first={first} documents={documents} />;
}
