import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { ExportButton } from "@/components/export-button";
import { Register } from "@/components/register";
import { StatusBadge, buttonClass } from "@/components/ui";
import { dateTime } from "@/lib/format";
import { currentUser } from "@/lib/server/current-user";

import { QuickActions } from "./quick-actions";

type Row = { id: string; name: string; email: string; phone: string; excerpt: string; status: string; createdAt: string };

// "رسائل الموقع": what visitors send through the contact form on the public site. It is the institute's inbox rather
// than anyone's personal one, so it lives with the settings screens and needs settings.manage - a message nobody can
// read is a message nobody answers.
export default async function ContactMessagesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await currentUser();
  if (!me.permissions.includes("settings.manage")) notFound();
  const [t, nav, f] = await Promise.all([getTranslations("contactMessages"), getTranslations("nav"), searchParams]);

  return (
    <Register<Row>
      path="/settings/messages"
      endpoint="contact-messages"
      title={t("title")}
      subtitle={t("subtitle")}
      searchLabel={t("search")}
      filters={f}
      toQuery={(x) => ({ ...(x.q ? { search: x.q } : {}), ...(x.status ? { status: x.status } : {}), ...(x.kind === "registration" ? { registrations: "true" } : {}) })}
      chips={[{
        param: "kind",
        label: t("kindFilter"),
        options: [{ value: "registration", label: t("registrations") }],
      }, {
        param: "status",
        label: t("statusFilter"),
        options: [
          { value: "New", label: t("status.New") },
          { value: "Handled", label: t("status.Handled") },
        ],
      }]}
      emptyText={t("empty")}
      rowKey={(r) => r.id}
      lead={1}
      rowActions={(r) => [{ kind: "open", href: `/settings/messages/${r.id}` }]}
      actions={
        <>
          {me.permissions.includes("reports.export") ? (
            <ExportButton endpoint="contact-messages/registrations/export" filters={{ status: f.status, search: f.q }}
              label={t("export.open")} note={t("export.note")} done={t("export.done")} />
          ) : null}
          <Link href="/settings" className={buttonClass("outline")}>{nav("settings")}</Link>
        </>
      }
      columns={[
        { label: t("received"), cell: (r) => <bdi className="font-mono text-[13px]">{dateTime(r.createdAt)}</bdi> },
        { label: t("sender"), cell: (r) => <Link href={`/settings/messages/${r.id}`} className="font-semibold text-ink hover:underline">{r.name}</Link> },
        {
          label: t("contact"),
          cell: (r) => (
            <span className="flex flex-col">
              <bdi>{r.email}</bdi>
              <bdi className="font-mono text-[13px] text-ink-muted">{r.phone}</bdi>
            </span>
          ),
        },
        { label: t("message"), cell: (r) => <span className="text-ink-muted">{r.excerpt}</span> },
        { label: t("stateCol"), cell: (r) => <StatusBadge status={r.status} label={t(`status.${r.status}`)} /> },
        { label: t("quick"), cell: (r) => <QuickActions id={r.id} email={r.email} phone={r.phone} status={r.status} /> },
      ]}
    />
  );
}
