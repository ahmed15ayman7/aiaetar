import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Alert, Card, Detail, PageHead, StatusBadge, buttonClass } from "@/components/ui";
import { dateTime } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";

import { QuickActions } from "../quick-actions";
import { MarkHandled } from "./mark-handled";

// The detail rows are data for <Detail>, which keys each row when it renders it.
/* eslint-disable react/jsx-key */

type Message = {
  id: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  status: string;
  createdAt: string;
  handledAt?: string | null;
  handledByUserId?: string | null;
};

// One message from the public site, in full. The text is shown as text, never as markup: a visitor typed it.
export default async function ContactMessagePage({ params }: { params: Promise<{ id: string }> }) {
  const me = await currentUser();
  if (!me.permissions.includes("settings.manage")) notFound();

  const { id } = await params;
  const [t, result] = await Promise.all([
    getTranslations("contactMessages"),
    backendGet<Message>(`contact-messages/${id}`),
  ]);
  if (!result.success || !result.data) {
    return (
      <div className="flex flex-col gap-6">
        <PageHead title={t("title")} actions={<Link href="/settings/messages" className={buttonClass("outline")}>{t("back")}</Link>} />
        <Alert>{t("loadFailed")}</Alert>
      </div>
    );
  }

  const m = result.data;

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title={m.name}
        subtitle={<bdi className="font-mono text-[13px]">{dateTime(m.createdAt)}</bdi>}
        actions={<Link href="/settings/messages" className={buttonClass("outline")}>{t("back")}</Link>}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card title={t("body")} extra={<StatusBadge status={m.status} label={t(`status.${m.status}`)} />}>
          <p className="whitespace-pre-wrap text-[15px] leading-7 text-ink">{m.message}</p>
        </Card>

        <div className="flex flex-col gap-6">
          <Card title={t("contact")} extra={<QuickActions id={m.id} email={m.email} phone={m.phone} status="" />}>
            <Detail
              items={[
                [t("sender"), m.name],
                [t("email"), <bdi>{m.email}</bdi>],
                [t("phone"), <bdi className="font-mono">{m.phone}</bdi>],
                [t("received"), <span className="font-mono">{dateTime(m.createdAt)}</span>],
                [t("handledAt"), m.handledAt ? <span className="font-mono">{dateTime(m.handledAt)}</span> : null],
              ]}
            />
          </Card>

          {m.status === "New" ? (
            <Card title={t("markHandled")}>
              <p className="mb-4 text-[13px] text-ink-muted">{t("markHandledHint")}</p>
              <MarkHandled id={m.id} />
            </Card>
          ) : null}

        </div>
      </div>
    </div>
  );
}
