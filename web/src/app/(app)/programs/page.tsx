import type { Metadata } from "next";

import { CatalogueUnavailable } from "@/components/programs/catalogue-unavailable";
import { ProgramsCatalog } from "@/components/programs/programs-catalog";
import { getCatalogue } from "@/lib/programs-api";

// The catalogue is the system's, not the site's: it is asked for on every request, and the API keeps its own copy for
// fifteen minutes. An import in the dashboard shows up here without a deploy.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Programs | البرامج",
  description: "The institute's accredited diplomas, short courses, e-learning and leadership programs.",
};

export default async function ProgramsPage() {
  const result = await getCatalogue();

  return result.ok ? <ProgramsCatalog catalogue={result.catalogue} /> : <CatalogueUnavailable />;
}
