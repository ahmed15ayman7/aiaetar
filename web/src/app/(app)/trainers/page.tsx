import type { Metadata } from "next";

import { TrainersGrid } from "@/components/trainers/trainers-grid";
import { TrainersUnavailable } from "@/components/trainers/trainers-unavailable";
import { getTrainers } from "@/lib/trainers";

// The faculty is the system's, not the site's: it is asked for on every request, so a profile published in the
// dashboard is on this page without a deploy.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Trainers | المدربون",
  description: "The institute's faculty: the people who teach AIAETAR's programmes.",
};

export default async function TrainersPage() {
  const result = await getTrainers();

  return result.ok ? <TrainersGrid trainers={result.trainers} /> : <TrainersUnavailable />;
}
