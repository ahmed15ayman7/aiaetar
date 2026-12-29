import "server-only";

import { cache } from "react";

import { backendGet } from "./backend";
import { currentUser } from "./current-user";

export type QueueItem = { id: string; serial?: string | null; holderName: string; templateCode: string; templateName: string };
type Page<T> = { totalItems: number; items: T[] };

// What waits for the signed-in user's decision (scope R1 "مستني اعتمادك"), once per request: the header's
// notifications and the home page read the same answer. Only the queues their permissions open.
export const waitingFor = cache(async () => {
  const me = await currentUser();
  const [docs, transfers, contracts] = await Promise.all([
    me.permissions.includes("certificates.approve") ? backendGet<Page<QueueItem>>("certificates/approvals?pageSize=5") : null,
    me.permissions.includes("payments.confirm") ? backendGet<Page<unknown>>("enrollments?paymentStatus=ReceiptSubmitted&pageSize=1") : null,
    me.permissions.includes("payments.confirm") ? backendGet<Page<unknown>>("cohorts?receiptWaiting=true&pageSize=1") : null,
  ]);
  return {
    docs: docs ? { count: docs.data?.totalItems ?? 0, items: docs.data?.items ?? [], href: "/approvals?tab=docs" } : null,
    transfers: transfers ? { count: (transfers.data?.totalItems ?? 0) + (contracts?.data?.totalItems ?? 0), href: "/approvals?tab=pay" } : null,
  };
});
