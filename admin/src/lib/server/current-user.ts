import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import type { Portal } from "@/lib/portal";

import { backendGet } from "./backend";

export type CurrentUser = {
  id: string;
  email: string;
  fullName: string;
  preferredLanguage: string;
  role?: string | null;
  roleDisplayName?: string | null;
  twoFactorEnabled: boolean;
  twoFactorRequired: boolean;
  permissions: string[];
  testEnvironmentAvailable?: boolean;
  // Set for a facility's own account, which has the portal and nothing else.
  portal?: Portal | null;
};

// The signed-in user, once per request. No session (or a dead one) goes to sign-in.
export const currentUser = cache(async (): Promise<CurrentUser> => {
  const result = await backendGet<CurrentUser>("auth/me");
  if (!result.success || !result.data) redirect("/login");
  return result.data;
});
