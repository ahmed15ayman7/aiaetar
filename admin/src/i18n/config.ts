export const locales = ["ar", "en"] as const;
export type Locale = (typeof locales)[number];

// Arabic first (scope); English is a per-user choice. Kept in a cookie so the server renders the right direction.
export const defaultLocale: Locale = "ar";
export const LOCALE_COOKIE = "aiaetar_locale";

export const isLocale = (value: string | undefined): value is Locale => locales.includes(value as Locale);
export const direction = (locale: Locale) => (locale === "ar" ? "rtl" : "ltr");
