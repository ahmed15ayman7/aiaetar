import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Card, Detail, PageHead, StatusBadge } from "@/components/ui";
import { dateTime } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { SubmissionDecide, SubmissionSchedule } from "./submission-decide";

// The detail rows are data for <Detail>, which keys each row when it renders it.
/* eslint-disable react/jsx-key */

type Details = {
  id: string;
  trackingNumber: string;
  fullName: string;
  email: string;
  title: string;
  categoryName?: string | null;
  status: string;
  createdAt: string;
  decidedAt?: string | null;
  versionCount: number;
  summary?: string | null;
  fileId: string;
  decisionNote?: string | null;
  articleId?: string | null;
  issueId?: string | null;
  versions: { versionNumber: number; fileId: string; note?: string | null; createdAt: string }[];
  events: { status: string; note?: string | null; createdAt: string }[];
};
type Issues = { items: { id: string; number: number; year: number; month: number; title: string; status: string }[] };

// One submission: what the writer sent, every version, the trail of decisions, and the two ways forward: a decision,
// or scheduling it into an issue once it is accepted.
export default async function SubmissionPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await currentUser();
  if (!me.permissions.includes("magazine.edit")) notFound();
  const canPublish = me.permissions.includes("magazine.publish");

  const { id } = await params;
  const [t, journal, result, issues] = await Promise.all([
    getTranslations("journal.submission"),
    getTranslations("journal"),
    backendGet<Details>(`magazine/submissions/${id}`),
    backendGet<Issues>("magazine/issues?pageSize=100"),
  ]);
  if (!result.success || !result.data) notFound();
  const s = result.data;
  const open = !["Published", "Rejected"].includes(s.status);

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title={s.title}
        subtitle={<span className="font-mono text-[13px]" dir="ltr">{s.trackingNumber}</span>}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          <Card title={journal("submissionsLabel")} extra={<StatusBadge status={s.status} label={journal(`status.${s.status}`)} />}>
            <Detail
              items={[
                [t("writer"), s.fullName],
                [t("email"), <bdi>{s.email}</bdi>],
                [journal("category"), s.categoryName],
                [t("summary"), s.summary],
                [t("currentFile"), <a href={`/api/backend/files/${s.fileId}`} target="_blank" rel="noreferrer" className="text-accent-ink hover:underline">{t("openFile")}</a>],
                [t("received"), <span className="font-mono">{dateTime(s.createdAt)}</span>],
                [t("decidedAt"), s.decidedAt ? <span className="font-mono">{dateTime(s.decidedAt)}</span> : null],
                [t("decisionNote"), s.decisionNote],
                [t("article"), s.articleId],
              ]}
            />
          </Card>

          <Card title={t("versions")}>
            <ol className="flex flex-col divide-y divide-line text-sm">
              {s.versions.map((v) => (
                <li key={v.versionNumber} className="flex flex-wrap items-center justify-between gap-3 py-2">
                  <span className="font-mono">v{v.versionNumber}</span>
                  <a href={`/api/backend/files/${v.fileId}`} target="_blank" rel="noreferrer" className="text-accent-ink hover:underline">{t("openFile")}</a>
                  <span className="min-w-0 flex-1 text-ink-muted">{v.note ?? ""}</span>
                  <span className="font-mono text-[13px] text-ink-muted">{dateTime(v.createdAt)}</span>
                </li>
              ))}
            </ol>
          </Card>

          <Card title={t("trail")}>
            <ol className="flex flex-col gap-3 text-sm">
              {s.events.map((e, i) => (
                <li key={i} className="flex flex-wrap items-baseline gap-3">
                  <StatusBadge status={e.status} label={journal(`status.${e.status}`)} />
                  <span className="min-w-0 flex-1">{e.note ?? ""}</span>
                  <span className="font-mono text-[13px] text-ink-muted">{dateTime(e.createdAt)}</span>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          {open ? (
            <Card title={t("decision")}>
              <SubmissionDecide id={s.id} status={s.status} />
            </Card>
          ) : null}
          {canPublish && s.status === "Accepted" ? (
            <Card title={t("schedule")}>
              <SubmissionSchedule
                id={s.id}
                issues={(issues.data?.items ?? [])
                  .filter((x) => x.status !== "Published")
                  .map((x) => ({ id: x.id, label: `#${x.number} · ${x.year}-${String(x.month).padStart(2, "0")} · ${x.title}` }))}
              />
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
