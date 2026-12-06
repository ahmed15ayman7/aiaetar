import { redirect } from "next/navigation";

// The list of issues is the journal's own page. This route exists so the parent of an issue's address leads somewhere.
export default async function IssuesIndexPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) if (value) query.set(key, value);
  redirect(query.size > 0 ? `/journal?${query}` : "/journal");
}
