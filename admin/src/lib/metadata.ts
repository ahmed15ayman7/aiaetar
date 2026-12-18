import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

// The browser tab's title for a page or a whole section, in the signed-in person's language.
export const titled = (namespace: string, key: string) => async (): Promise<Metadata> =>
  ({ title: (await getTranslations(namespace))(key) });
