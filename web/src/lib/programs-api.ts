import { backend, callerHeaders } from "./backend";

import { buildCatalogue, type ApiProgram, type Catalogue } from "./programs";

// Both languages in one go: the API resolves each program's text to the language of the request, so the catalogue is
// asked for twice. A failure on either is a failure of the page: half a catalogue is emptier than the list it
// replaces, and there is no version of this page where showing fewer programs is the safer choice.
//
// Two callers, two needs. The programs page answers every visitor, so it says who it is acting for and reads fresh
// every time. The home page shows four of the same programs inside a page it rebuilds on a schedule: there, one read
// serves everyone, and asking for the visitor's address would only make the page uncacheable.
export async function getCatalogue(
  options?: { revalidateSeconds?: number; perVisitor?: boolean }
): Promise<{ ok: true; catalogue: Catalogue } | { ok: false }> {
  const headers = options?.perVisitor === false ? {} : await callerHeaders();
  const read = { revalidateSeconds: options?.revalidateSeconds };
  const [en, ar] = await Promise.all([
    backend.get<ApiProgram[]>("/api/v1/public/programs", { ...headers, "Accept-Language": "en" }, read),
    backend.get<ApiProgram[]>("/api/v1/public/programs", { ...headers, "Accept-Language": "ar" }, read),
  ]);

  if (!en.ok || !ar.ok || !en.data || !ar.data)
    return { ok: false };

  return { ok: true, catalogue: buildCatalogue(en.data, ar.data) };
}
