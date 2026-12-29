import "server-only";

import { notFound } from "next/navigation";

import { canOpen, type Portal, type PortalSection } from "@/lib/portal";

import { backendGet } from "./backend";
import { currentUser } from "./current-user";

// A portal page's first line: who is asking, and 404 for a page their role does not have.
export async function portalFor(section: PortalSection): Promise<Portal> {
  const { portal } = await currentUser();
  if (!portal?.open || !canOpen(portal.role, section)) notFound();
  return portal;
}

// What a page can't be drawn without. A refusal or an outage goes to error.tsx instead of drawing zeros.
export async function portalGet<T>(path: string): Promise<T> {
  const result = await backendGet<T>(`portal/${path}`);
  if (!result.success || result.data == null) throw new Error(`portal/${path} answered ${result.statusCode}`);
  return result.data;
}
