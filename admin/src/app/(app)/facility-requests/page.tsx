import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Register } from "@/components/register";
import { StatusBadge } from "@/components/ui";
import { day } from "@/lib/format";
import { requestStatuses, type FacilityRequest } from "@/lib/portal";
import { currentUser } from "@/lib/server/current-user";
import { AnswerRequest } from "./answer-request";

const tone = { Received: "Pending", InProgress: "Draft", Done: "Active" } as const;

// What facilities ask the institute for from their portal: each has a number, a state and the institute's reply.
export default async function FacilityRequestsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await currentUser();
  if (!me.permissions.includes("facilities.view")) notFound();
  const canManage = me.permissions.includes("facilities.manage");
  const [t, r, nav, f] = await Promise.all([getTranslations("facilityRequests"), getTranslations("portal.requests"), getTranslations("nav"), searchParams]);

  return (
    <Register<FacilityRequest>
      path="/facility-requests"
      endpoint="facility-requests"
      title={nav("facilityRequests")}
      subtitle={t("subtitle")}
      searchLabel=""
      searchable={false}
      filters={f}
      toQuery={(x) => ({ ...(x.status ? { status: x.status } : {}), ...(x.facilityId ? { facilityId: x.facilityId } : {}) })}
      chips={[{ param: "status", label: t("state"), options: requestStatuses.map((s) => ({ value: s, label: r(`status.${s}`) })) }]}
      emptyText={t("empty")}
      rowKey={(x) => x.id}
      lead={1}
      columns={[
        { label: t("number"), cell: (x) => <span className="ai-mono" dir="ltr">{x.number}</span> },
        { label: t("request"), cell: (x) => <span className="flex flex-col"><b>{x.title}</b><span className="text-[13px] text-ink-muted">{r(`kind.${x.kind}`)}</span></span> },
        { label: t("facility"), cell: (x) => <Link href={`/facilities/${x.facilityId}`} className="text-accent-ink hover:underline">{x.facilityName}</Link> },
        { label: t("sentAt"), cell: (x) => <span className="ai-mono">{day(x.createdAt)}</span> },
        { label: t("state"), cell: (x) => <StatusBadge status={tone[x.status]} label={r(`status.${x.status}`)} /> },
        { label: t("reply"), cell: (x) => <AnswerRequest request={x} canManage={canManage} /> },
      ]}
    />
  );
}
