"use server";

import { cookies } from "next/headers";

import { THEME_COOKIE, isTheme } from "./theme";

// The theme switch in the header. Dark is the default, so choosing it clears the cookie.
export async function setTheme(theme: string) {
  if (!isTheme(theme)) return;
  (await cookies()).set(THEME_COOKIE, theme, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
}
