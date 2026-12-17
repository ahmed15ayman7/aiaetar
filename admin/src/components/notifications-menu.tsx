import { getTranslations } from "next-intl/server";

import { NotificationsBell, type BellItem, type RegisterCount } from "@/components/notifications-bell";
import { backendGet } from "@/lib/server/backend";

type Page<T> = { items: T[]; totalItems: number };
type Count = { totalItems: number };

// What needs this person's attention right now: the bell's own feed (in-app notifications, newest first) and the
// registers it still counts - certificates and documents waiting for their approval, and emails that gave up sending.
// The feed is pushed live by the hub; the register counts are read here, on the server, on each page load.
export async function NotificationsMenu({ permissions, approvals }: { permissions: string[]; approvals: number }) {
  const t = await getTranslations("notifications");
  const [feed, unread, documents, emails] = await Promise.all([
    backendGet<Page<BellItem>>("notifications/in-app?pageSize=20"),
    backendGet<number>("notifications/in-app/unread-count"),
    permissions.includes("documents.approve") ? backendGet<Count>("documents?status=PendingApproval&pageSize=1") : null,
    permissions.includes("audit.view") ? backendGet<Count>("notifications/emails?status=Failed&pageSize=1") : null,
  ]);

  const registers: RegisterCount[] = [
    { href: "/approvals", label: t("certificates"), n: approvals },
    { href: "/documents?status=PendingApproval", label: t("documents"), n: documents?.data?.totalItems ?? 0 },
    { href: "/settings/emails", label: t("emails"), n: emails?.data?.totalItems ?? 0 },
  ].filter((x) => x.n > 0);

  return (
    <NotificationsBell
      initialItems={feed?.data?.items ?? []}
      initialUnread={unread?.data ?? 0}
      registers={registers}
    />
  );
}
