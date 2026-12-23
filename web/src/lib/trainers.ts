import { backend, callerHeaders } from "./backend";

// A trainer as the system publishes them: the institute's own copy about the people who teach. No id numbers and no
// contact details cross this boundary, and a draft never arrives here at all.
export type Trainer = {
  id: string;
  fullName: string;
  fullNameAr?: string | null;
  title?: string | null;
  titleAr?: string | null;
  bio?: string | null;
  bioAr?: string | null;
  photoUrl?: string | null;
};

// The list is asked for on every request: a trainer published in the dashboard appears here without a deploy.
export async function getTrainers(): Promise<{ ok: true; trainers: Trainer[] } | { ok: false }> {
  const result = await backend.get<Trainer[]>("/api/v1/public/trainers", await callerHeaders());
  if (!result.ok || !result.data) return { ok: false };
  return { ok: true, trainers: result.data };
}
