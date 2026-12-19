import "server-only";

import { cookies } from "next/headers";

import { ENV_COOKIE } from "@/lib/environment";

// The user switched to the test environment (the switch beside the language picker).
export async function inTestEnvironment(): Promise<boolean> {
  return (await cookies()).get(ENV_COOKIE)?.value === "test";
}
