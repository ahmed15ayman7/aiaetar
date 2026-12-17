// The dashboard is worked in the navy theme (design system tokens.json "dark"); light is the
// secondary variant a user can choose. Kept in a cookie so the server renders the right theme and
// the page never flashes the wrong one.
export const themes = ["auto", "dark", "light"] as const;
export type Theme = (typeof themes)[number];

export const defaultTheme: Theme = "dark";
export const THEME_COOKIE = "aiaetar_theme";

export const isTheme = (value: string | undefined): value is Theme => themes.includes(value as Theme);
