"use client";

import { HttpTransportType, HubConnectionBuilder, LogLevel } from "@microsoft/signalr";
import { Bell } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api";
import { notificationLabel } from "@/lib/notification-label";

// One row of the bell, as the API sends it: the type and the values, never the sentence.
export type BellItem = {
  id: string;
  type: string;
  payload: Record<string, string>;
  relatedId?: string | null;
  isRead: boolean;
  createdAt: string;
};

export type RegisterCount = { href: string; label: string; n: number };

// Where a notification leads. The record id comes from the API; the route is the admin's own, so a route rename is a
// change here and never a migration.
function hrefOf(item: BellItem): string {
  switch (item.type) {
    case "certificate.submitted":
    case "certificate.returned":
      return item.relatedId ? `/certificates/${item.relatedId}` : "/certificates";
    case "document.submitted":
      return item.relatedId ? `/documents/${item.relatedId}` : "/documents";
    case "badge.submitted":
      return item.relatedId ? `/badges/${item.relatedId}` : "/badges";
    case "assessment.submitted":
    case "assessment.reviewed":
    case "assessment.returned":
      return item.relatedId ? `/assessments/${item.relatedId}` : "/assessments";
    case "payment.receipt-submitted":
      return "/approvals?tab=pay";
    case "magazine.submission-received":
    case "magazine.submission-revised":
      return "/journal/submissions";
    case "verification.report-received":
      return "/quality";
    case "contact.received":
      return item.relatedId ? `/settings/messages/${item.relatedId}` : "/settings/messages";
    case "registration.received":
      return item.relatedId ? `/registrations/requests/${item.relatedId}` : "/registrations";
    case "certificate.bulk-issue-finished":
      return "/certificates/bulk";
    case "notification.email-gave-up":
      return "/settings/emails";
    case "facility.request-received":
      return "/facility-requests";
    case "facility.receipt-submitted":
      return "/approvals?tab=pay";
    case "facility.evidence-submitted":
      return `/${item.payload.target === "badge" ? "badges" : "findings"}/${item.relatedId}`;
    default:
      return "/";
  }
}

// The bell: what needs this person's attention. The registers are counted on the server (the same numbers the sidebar
// shows) and the feed arrives over SignalR, through the BFF like every other call - web sockets cannot pass the BFF,
// so it uses server-sent events or long polling, and the page still works if the hub cannot be reached.
export function NotificationsBell({
  initialItems,
  initialUnread,
  registers,
}: {
  initialItems: BellItem[];
  initialUnread: number;
  registers: RegisterCount[];
}) {
  const t = useTranslations("notifications");
  const toast = useToast();
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [unread, setUnread] = useState(initialUnread);
  // The panel exists only while open: Chrome still lays out a closed <details>' content, and in RTL this 320px panel
  // then stretched a phone's page sideways.
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const connection = new HubConnectionBuilder()
      .withUrl("/api/backend/notifications/hub", {
        transport: HttpTransportType.ServerSentEvents | HttpTransportType.LongPolling,
      })
      .configureLogging(LogLevel.None)
      .build();

    // A notification arrives: it goes to the top of the list, the count goes up, and it is announced once - the same
    // toast a form uses, fired from outside a form.
    connection.on("notification", (item: BellItem) => {
      setItems((current) => [item, ...current.filter((x) => x.id !== item.id)].slice(0, 20));
      setUnread((n) => n + 1);
      toast(notificationLabel(t, item));
    });

    connection.start().catch(() => {
      // No live channel: the page still shows the feed it was rendered with.
    });
    return () => {
      void connection.stop();
    };
  }, [t, toast]);

  // The badge is the unread notifications, nothing else. The register rows below are the work still waiting (a
  // certificate to approve, a document to approve, mail that gave up) and each of those now also raises a
  // notification, so adding them would count the same item twice - one certificate awaiting approval showed as 2.
  // The registers stay in the panel as links with their own counts; the badge answers "what has arrived".
  const total = unread;

  async function open(item: BellItem) {
    if (!item.isRead) {
      setItems((current) => current.map((x) => (x.id === item.id ? { ...x, isRead: true } : x)));
      setUnread((n) => Math.max(0, n - 1));
      void api.post(`notifications/in-app/${item.id}/read`);
    }
    router.push(hrefOf(item));
  }

  async function readAll() {
    setItems((current) => current.map((x) => ({ ...x, isRead: true })));
    setUnread(0);
    await api.post("notifications/in-app/read-all");
    router.refresh();
  }

  return (
    <details className="relative" onToggle={(e) => setShown(e.currentTarget.open)}>
      <summary
        aria-label={total ? t("labelCount", { n: total }) : t("label")}
        className="relative flex size-9 cursor-pointer list-none items-center justify-center rounded-sm text-ink-muted hover:bg-surface-sunken hover:text-ink [&::-webkit-details-marker]:hidden"
      >
        <Bell size={18} aria-hidden />
        {total ? <span className="absolute -top-0.5 -end-0.5 min-w-4 rounded-full bg-accent px-1 text-center text-[10px] font-bold leading-4 text-on-accent">{total > 99 ? "99+" : total}</span> : null}
      </summary>
      {shown ? <div role="region" aria-label={t("label")} className="absolute end-0 top-11 z-30 w-80 max-sm:fixed max-sm:inset-x-4 max-sm:top-20 max-sm:w-auto rounded-lg border border-line bg-surface p-3 shadow-card">
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-sm font-bold text-heading">{t("title")}</p>
          {unread ? (
            <button type="button" onClick={readAll} className="text-xs font-semibold text-accent-ink hover:underline">
              {t("markAll")}
            </button>
          ) : null}
        </div>

        {items.length === 0 ? (
          <p className="mb-2 text-sm text-ink-muted">{t("none")}</p>
        ) : (
          <ul className="mb-2 flex max-h-80 flex-col overflow-y-auto">
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => open(item)}
                  className={`flex w-full items-start gap-2 rounded-sm px-2 py-2 text-start text-sm hover:bg-surface-sunken ${item.isRead ? "text-ink-muted" : "font-semibold text-ink"}`}
                >
                  {!item.isRead ? <span aria-hidden className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent" /> : null}
                  <span className="min-w-0 flex-1">
                    {notificationLabel(t, item)}
                    <span className="mt-0.5 block text-[11px] font-normal text-ink-muted">{item.createdAt.slice(0, 10)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {registers.length ? (
          <>
            <p className="mb-1 border-t border-line pt-2 text-xs font-semibold text-ink-muted">{t("registers")}</p>
            <ul className="flex flex-col">
              {registers.map((x) => (
                <li key={x.href}>
                  <Link href={x.href} className="flex items-center justify-between gap-3 rounded-sm px-2 py-1.5 text-sm text-ink hover:bg-surface-sunken">
                    <span>{x.label}</span>
                    <span className="font-mono font-semibold text-accent-ink">{x.n}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </div> : null}
    </details>
  );
}
