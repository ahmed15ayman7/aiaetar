import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Register } from "@/components/register";
import { StatusBadge } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { LinkFacility, type ContractCohort } from "./link-facility";

const PATH = "/facilities/cohorts";
const needed = ["programs.manage", "people.view", "facilities.view"];

// Contract cohorts and the registered facility each belongs to. A cohort recorded with a typed name only stays out of
// every portal until someone who knows the contract links it here.
export default async function FacilityCohortsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await currentUser();
  if (!needed.every((p) => me.permissions.includes(p))) notFound();
  const [t, p, f, facilities] = await Promise.all([
    getTranslations("facilityCohorts"),
    getTranslations("programs"),
    searchParams,
    // shortcut: the first 100 active facilities, a search on the server when the register outgrows them.
    backendGet<{ items: { id: string; name: string }[] }>("facilities?isActive=true&pageSize=100"),
  ]);

  return (
    <Register<ContractCohort>
      path={PATH}
      endpoint="cohorts"
      title={t("title")}
      subtitle={t("subtitle")}
      searchLabel=""
      searchable={false}
      filters={f}
      toQuery={(x) => ({ type: "Contract", ...(x.linked === "true" || x.linked === "false" ? { linked: x.linked } : {}) })}
      chips={[{ param: "linked", label: t("state"), options: [{ value: "false", label: t("unlinked") }, { value: "true", label: t("linked") }] }]}
      emptyText={t("empty")}
      rowKey={(x) => x.id}
      columns={[
        { label: p("cohort"), cell: (x) => <span className="flex flex-col"><b>{x.programTitle}</b><span className="ai-mono text-[13px] text-ink-muted" dir="ltr">{x.code}</span></span> },
        { label: p("dates"), cell: (x) => <span className="ai-mono" dir="ltr">{x.startDate} → {x.endDate}</span> },
        { label: t("facility"), cell: (x) => (x.facilityId ? <Link href={`/facilities/${x.facilityId}`} className="text-accent-ink hover:underline">{x.facilityName}</Link> : x.facilityName ?? "—") },
        { label: t("state"), cell: (x) => <StatusBadge status={x.facilityId ? "Active" : "Pending"} label={t(x.facilityId ? "linked" : "unlinked")} /> },
        { label: t("action"), cell: (x) => <LinkFacility cohort={x} facilities={facilities.data?.items ?? []} /> },
      ]}
    />
  );
}
