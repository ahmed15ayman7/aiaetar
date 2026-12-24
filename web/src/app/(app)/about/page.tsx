import type { Metadata } from "next";

import { AboutContent } from "@/components/about/about-content";
import { getTeam } from "@/lib/team";

// The page's own copy is the site's; the leadership block is the system's, asked for on every request so an entry
// published in the dashboard appears without a deploy.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About | من نحن",
  description: "The American Institute of Applied Education for Tourism and Administrative Research.",
};

export default async function AboutPage() {
  const result = await getTeam();

  // The block is one section of a page that is otherwise the site's own copy: if the system does not answer, the page
  // still reads, and the block is left out rather than filled with an old list.
  return <AboutContent team={result.ok ? result.team : []} />;
}
