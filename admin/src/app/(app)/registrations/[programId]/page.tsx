import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { ExportButton } from "@/components/export-button";
import { Register } from "@/components/register";
import { StatusBadge, buttonClass } from "@/components/ui";
import { dateTime, filterHref } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";

import { ProgramPicker } from "../program-picker";
import { RowActions } from "../request-actions";
import { STATUSES, type Counts, type PageCard, type PageDetails, type Request } from "../types";

// One program's requests. The first two questions of its form are columns; the rest are on the request itself.
export default async function RequestsPage({ params, searchParams }: { params: Promise<{ programId: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await currentUser();
  if (!me.permissions.includes("programs.manage")) notFound();
  const [{ programId }, f] = await Promise.all([params, searchParams]);
  const [t, pages, page] = await Promise.all([
    getTranslations("registrations"),
    backendGet<PageCard[]>("registration-pages"),
    backendGet<PageDetails>(`registration-pages/${programId}`),
  ]);
  if (!page.data?.exists) notFound();
  const p = page.data;
  const path = `/registrations/${programId}`;

  return (
    <Register<Request>
      path={path}
      endpoint={`registration-pages/${programId}/registrations`}
      title={t("requests")}
      subtitle={p.programTitle}
      searchLabel={t("search")}
      filters={f}
      toQuery={(x) => ({ ...(x.q ? { search: x.q } : {}), ...(x.status ? { status: x.status } : {}) })}
      chips={[{ param: "status", label: t("statusFilter"), options: STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) })) }]}
      top={
        <>
          <ProgramPicker pages={pages.data ?? [p]} current={programId} />
          <nav className="reg-tiles" aria-label={t("statusFilter")}>
            {STATUSES.map((s) => (
              <Link key={s} href={filterHref(path, f, { status: f.status === s ? undefined : s })} aria-current={f.status === s ? "page" : undefined}>
                <span>{t(`status.${s}`)}</span><b>{p.counts[s.toLowerCase() as keyof Counts]}</b>
              </Link>
            ))}
          </nav>
        </>
      }
      emptyText={t("empty")}
      rowKey={(r) => r.id}
      rowActions={(r) => [{ kind: "open", href: `/registrations/requests/${r.id}` }]}
      actions={
        <>
          {me.permissions.includes("reports.export") ? (
            <ExportButton endpoint={`registration-pages/${programId}/registrations/export`} filters={{ status: f.status, search: f.q }}
              label={t("export.open")} note={t("export.note")} done={t("export.done")} />
          ) : null}
          <Link href={`${path}/setup`} className={buttonClass("outline")}>{t("setup")}</Link>
        </>
      }
      columns={[
        {
          label: t("applicant"),
          cell: (r) => (
            <Link href={`/registrations/requests/${r.id}`} className="flex flex-col font-semibold text-ink hover:underline">
              {r.name}
              <bdi className="font-mono text-[13px] font-normal text-ink-muted">{r.phone}</bdi>
            </Link>
          ),
        },
        { label: t("received"), cell: (r) => <bdi className="font-mono text-[13px]">{dateTime(r.createdAt)}</bdi> },
        ...p.questions.slice(0, 2).map((q) => ({
          label: q.labelAr,
          cell: (r: Request) => <bdi>{r.answers.find((a) => a.questionId === q.id)?.value || "—"}</bdi>,
        })),
        { label: t("statusFilter"), cell: (r) => <StatusBadge status={r.status} label={t(`status.${r.status}`)} /> },
        { label: t("quick"), cell: (r) => <RowActions id={r.id} email={r.email} phone={r.phone} status={r.status} /> },
      ]}
    />
  );
}
