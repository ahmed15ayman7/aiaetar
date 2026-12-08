import { backend, callerHeaders } from "./backend";

import { buildCatalogue, type ApiProgram, type Catalogue } from "./programs";

// Both languages in one go: the API resolves each program's text to the language of the request, so the catalogue is
// asked for twice. A failure on either is a failure of the page: half a catalogue is emptier than the list it
// replaces, and there is no version of this page where showing fewer programs is the safer choice.
export async function getCatalogue(): Promise<{ ok: true; catalogue: Catalogue } | { ok: false }> {
  const headers = await callerHeaders();
  const [en, ar] = await Promise.all([
    backend.get<ApiProgram[]>("/api/v1/public/programs", { ...headers, "Accept-Language": "en" }),
    backend.get<ApiProgram[]>("/api/v1/public/programs", { ...headers, "Accept-Language": "ar" }),
  ]);

  if (!en.ok || !ar.ok || !en.data || !ar.data)
    return { ok: false };

  return { ok: true, catalogue: buildCatalogue(en.data, ar.data) };
}
