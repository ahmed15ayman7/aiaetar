import { ProgramsCatalog } from "@/components/programs/programs-catalog";
import { getPublishedPrograms } from "@/lib/programs";

// Published programs come from the system; the site keeps no copy of its own.
export default async function ProgramsPage() {
  const { ok, items } = await getPublishedPrograms();
  return <ProgramsCatalog items={items} ok={ok} />;
}
