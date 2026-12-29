import type { PortalPayments } from "@/lib/portal";
import { titled } from "@/lib/metadata";
import { portalFor, portalGet } from "@/lib/server/portal";

import { PaymentsView } from "./view";

export const generateMetadata = titled("portal.nav", "payments");

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<{ pay?: string }> }) {
  await portalFor("payments");
  const [data, { pay }] = await Promise.all([portalGet<PortalPayments>("payments"), searchParams]);
  return <PaymentsView key={pay} data={data} pay={pay} />;
}
