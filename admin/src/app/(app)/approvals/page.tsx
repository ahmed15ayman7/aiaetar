import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { ApprovalQueue, type QueueRow } from "./approval-queue";

// "مستني اعتمادك" (prototype "approvals"), the documents tab: drafts and corrections, oldest first.
export default async function ApprovalsPage() {
  const me = await currentUser();
  const approves = me.permissions.includes("certificates.approve");
  if (!approves && !me.permissions.includes("payments.confirm")) notFound();

  const [t, nav, section] = await Promise.all([getTranslations("approvals"), getTranslations("nav"), getTranslations("section")]);
  // shortcut: one page of 100, the bulk-approve limit is 200; add paging if the queue ever runs longer.
  const queue = approves ? await backendGet<{ items: QueueRow[] }>("certificates/approvals?pageSize=100") : null;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-[30px] font-bold leading-[42px] text-heading">{nav("approvals")}</h1>
        <p className="text-sm text-ink-muted">{t("subtitle")}</p>
      </div>
      {/* InstaPay transfers and badges join this page with their screens. */}
      {queue ? <ApprovalQueue rows={queue.data?.items ?? []} /> : <Card><p className="text-ink-muted">{section("comingNext")}</p></Card>}
    </div>
  );
}
