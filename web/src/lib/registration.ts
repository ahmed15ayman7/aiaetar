import { cache } from "react";

import { backend, callerHeaders } from "./backend";
import type { RegistrationQuestion } from "./registration-rules";

export type RegistrationPageData = {
  slug: string;
  isOpen: boolean;
  title: string;
  description: string | null;
  hours: number | null;
  feeText: string | null;
  fee: number;
  modules: { title: string; text: string | null }[];
  receives: string[];
  questions: RegistrationQuestion[];
};

// Both languages in one go, like the catalogue: the visitor switches language without a new request. "missing" is
// only what the system says does not exist; a system that did not answer is "unavailable", because these addresses are
// printed in QR codes. Cached per request: the page and its title both ask.
export const getRegistrationPage = cache(async (slug: string) => {
  const headers = await callerHeaders();
  const path = `/api/v1/public/registration/${encodeURIComponent(slug)}`;
  const [en, ar] = await Promise.all([
    backend.get<RegistrationPageData>(path, { ...headers, "Accept-Language": "en" }),
    backend.get<RegistrationPageData>(path, { ...headers, "Accept-Language": "ar" }),
  ]);
  if (en.ok && ar.ok && en.data && ar.data) return { en: en.data, ar: ar.data };
  return !en.ok && en.code === "RegistrationPages.NotFound" ? ("missing" as const) : ("unavailable" as const);
});
