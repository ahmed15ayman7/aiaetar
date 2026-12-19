"use server";

import { cookies } from "next/headers";

import { ENV_COOKIE, type DataEnvironment } from "./environment";

export async function setEnvironment(environment: DataEnvironment) {
  const store = await cookies();
  if (environment === "test") store.set(ENV_COOKIE, "test", { path: "/", sameSite: "lax", httpOnly: true, maxAge: 60 * 60 * 24 * 30 });
  else store.delete(ENV_COOKIE);
}
