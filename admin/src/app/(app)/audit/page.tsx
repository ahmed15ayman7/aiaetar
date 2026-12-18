import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Register } from "@/components/register";
import { dateTime } from "@/lib/format";
import { currentUser } from "@/lib/server/current-user";

type Row = { id: string; at: string; actorName?: string | null; ipAddress?: string | null; action: string; entity: string; entityId?: string | null; changes: Record<string, unknown> };

// The append-only trail. Sensitive values arrive masked from the backend.
export default async function AuditPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await currentUser();
  if (!me.permissions.includes("audit.view")) notFound();
  const [t, nav, f] = await Promise.all([getTranslations("auditPage"), getTranslations("nav"), searchParams]);
  const action = (a: string) => (t.has(`actions.${a}`) ? t(`actions.${a}`) : a);
  return (
    <Register<Row>
      path="/audit"
      endpoint="audit"
      title={nav("audit")}
      subtitle={t("subtitle")}
      searchLabel={t("search")}
      filters={f}
      toQuery={(x) => ({ ...(x.q ? { entity: x.q } : {}), ...(x.action ? { action: x.action } : {}) })}
      chips={[{ param: "action", label: t("actionFilter"), options: ["Created", "Updated", "Deleted", "SignedIn", "SignInFailed", "SensitiveDataRevealed"].map((a) => ({ value: a, label: action(a) })) }]}
      emptyText={t("empty")}
      rowKey={(r) => r.id}
      lead={2}
      columns={[
        { label: t("when"), cell: (r) => <bdi className="whitespace-nowrap font-mono text-[13px]">{dateTime(r.at)}</bdi> },
        { label: t("actor"), cell: (r) => r.actorName ?? t("system") },
        { label: t("action"), cell: (r) => action(r.action) },
        { label: t("entity"), cell: (r) => <span className="font-mono" dir="ltr">{r.entity}</span> },
        { label: t("record"), cell: (r) => <span className="font-mono text-[12px]" dir="ltr">{r.entityId?.slice(0, 8) ?? "—"}</span> },
        { label: t("fields"), cell: (r) => {
          const fields = Object.keys(r.changes ?? {}).join(", ") || "—";
          return <span className="inline-block max-w-[280px] truncate align-bottom text-[13px] text-ink-muted" dir="ltr" title={fields}>{fields}</span>;
        } },
        { label: t("ip"), cell: (r) => <span className="font-mono text-[12px]" dir="ltr">{r.ipAddress ?? "—"}</span> },
      ]}
    />
  );
}
