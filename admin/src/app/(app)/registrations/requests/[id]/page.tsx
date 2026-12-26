import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Card, Detail, PageHead, StatusBadge, buttonClass } from "@/components/ui";
import { dateTime } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";

import { ContactLinks, StatusButtons } from "../../request-actions";
import type { Request } from "../../types";

// The detail rows are data for <Detail>, which keys each row when it renders it.
/* eslint-disable react/jsx-key */

// One request: what the applicant answered, and what happens next with it.
export default async function RequestPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await currentUser();
  if (!me.permissions.includes("programs.manage")) notFound();
  const { id } = await params;
  const [t, result] = await Promise.all([
    getTranslations("registrations"),
    backendGet<Request & { programId: string; programTitle: string }>(`registrations/${id}`),
  ]);
  if (!result.data) notFound();
  const r = result.data;

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title={r.name}
        subtitle={<>{r.programTitle} · <bdi className="font-mono text-[13px]">{dateTime(r.createdAt)}</bdi></>}
        actions={<Link href={`/registrations/${r.programId}`} className={buttonClass("outline")}>{t("back")}</Link>}
      />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card title={t("answers")}>
          {r.answers.length ? (
            <Detail items={r.answers.map((a) => [a.question, a.value ? <span className="whitespace-pre-wrap" dir="auto">{a.value}</span> : "—"])} />
          ) : (
            <p className="text-ink-muted">{t("noAnswers")}</p>
          )}
        </Card>
        <div className="flex flex-col gap-6">
          <Card title={t("statusFilter")} extra={<StatusBadge status={r.status} label={t(`status.${r.status}`)} />}>
            <StatusButtons id={r.id} status={r.status} />
            {r.status === "Accepted" && me.permissions.includes("people.manage") ? (
              <Link href={`/individuals/new?registration=${r.id}`} className={`${buttonClass("navy")} mt-4`}>{t("addTrainee")}</Link>
            ) : null}
          </Card>
          <Card title={t("contact")} extra={<span className="flex gap-2"><ContactLinks email={r.email} phone={r.phone} /></span>}>
            <Detail items={[[t("phone"), <bdi className="font-mono">{r.phone}</bdi>], [t("email"), <bdi>{r.email}</bdi>]]} />
          </Card>
        </div>
      </div>
    </div>
  );
}
