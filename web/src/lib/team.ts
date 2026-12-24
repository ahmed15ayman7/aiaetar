import { backend, callerHeaders } from "./backend";

// A person on the about page's leadership block, as the institute publishes them: management and expert faculty,
// with a photo only where there is one.
export type TeamMember = {
  id: string;
  fullName: string;
  fullNameAr?: string | null;
  title?: string | null;
  titleAr?: string | null;
  bio?: string | null;
  bioAr?: string | null;
  photoUrl?: string | null;
};

// Asked for on every request: an entry published in the dashboard appears here without a deploy.
export async function getTeam(): Promise<{ ok: true; team: TeamMember[] } | { ok: false }> {
  const result = await backend.get<TeamMember[]>("/api/v1/public/team", await callerHeaders());
  if (!result.ok || !result.data) return { ok: false };
  return { ok: true, team: result.data };
}
