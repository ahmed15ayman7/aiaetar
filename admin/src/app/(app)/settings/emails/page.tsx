import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Register } from "@/components/register";
import { RetryEmail } from "@/components/retry-email";
import { StatusBadge } from "@/components/ui";
import { dateTime } from "@/lib/format";
import { currentUser } from "@/lib/server/current-user";

type Row = {
  id: string;
  templateKey: string;
  to: string;
  toName?: string | null;
  subject: string;
  status: string;
  attempts: number;
  nextAttemptAt?: string | null;
  lastError?: string | null;
  failureReason?: string | null;
  sentAt?: string | null;
  createdAt: string;
};

// "سجل الإرسال": every email the system queued, what happened to it, and why it failed. Without this a mail server
// that refuses everything looks exactly like one that works.
export default async function EmailsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await currentUser();
  if (!me.permissions.includes("settings.manage")) notFound();
  const [t, f] = await Promise.all([getTranslations("emails"), searchParams]);

  return (
    <Register<Row>
      path="/settings/emails"
      endpoint="notifications/emails"
      title={t("title")}
      subtitle={t("subtitle")}
      searchLabel={t("search")}
      searchable={false}
      filters={f}
      toQuery={(x) => ({ ...(x.status ? { status: x.status } : {}) })}
      chips={[{
        param: "status",
        label: t("statusFilter"),
        options: [
          { value: "Failed", label: t("failed") },
          { value: "Pending", label: t("pending") },
          { value: "Sent", label: t("sent") },
          { value: "Skipped", label: t("skipped") },
        ],
      }]}
      emptyText={t("empty")}
      rowKey={(r) => r.id}
      lead={2}
      columns={[
        { label: t("template"), cell: (r) => <bdi className="font-mono text-[13px] text-ink">{r.templateKey}</bdi> },
        { label: t("to"), cell: (r) => <bdi>{r.toName ? `${r.toName} · ${r.to}` : r.to}</bdi> },
        { label: t("subject"), cell: (r) => <span className="text-ink">{r.subject}</span> },
        { label: t("status"), cell: (r) => <StatusBadge status={r.status} label={t(r.status.toLowerCase())} /> },
        { label: t("attempts"), cell: (r) => <bdi className="font-mono text-[13px]">{r.attempts}</bdi> },
        { label: t("when"), cell: (r) => <bdi className="whitespace-nowrap font-mono text-[13px]">{dateTime(r.sentAt ?? r.createdAt)}</bdi> },
        {
          label: t("error"),
          cell: (r) =>
            r.lastError ? (
              <span className="flex flex-col gap-0.5">
                <span className="text-[13px] font-semibold text-revoked">{t(`reason${r.failureReason ?? "NotAccepted"}`)}</span>
                <bdi className="font-mono text-[11px] text-ink-muted">{r.lastError}</bdi>
              </span>
            ) : ("—"),
        },
        { label: t("action"), cell: (r) => (r.status === "Failed" ? <span className="whitespace-nowrap"><RetryEmail id={r.id} /></span> : "—") },
      ]}
    />
  );
}
