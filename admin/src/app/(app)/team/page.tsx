import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import { DeleteButton } from "@/components/delete-button";
import { PublishToggle, TeamMemberEditor, TeamMemberPhoto, type TeamMember } from "@/components/team/team-editor";
import { Card, PageHead, StatusBadge } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";

type Page = { items: TeamMember[]; totalItems: number };

// The about page's leadership block, kept here. Only a published entry reaches the site, and a photo is optional.
export default async function TeamPage() {
  const me = await currentUser();
  if (!me.permissions.includes("content.manage")) notFound();
  const [t, locale] = await Promise.all([getTranslations("team"), getLocale()]);
  const list = await backendGet<Page>("team?pageSize=100");
  const members = list.success ? list.data?.items ?? [] : [];
  const name = (x: TeamMember) => (locale === "ar" && x.fullNameAr ? x.fullNameAr : x.fullName);
  const title = (x: TeamMember) => (locale === "ar" && x.titleAr ? x.titleAr : x.title);

  return (
    <div className="flex flex-col gap-6">
      <PageHead title={t("title")} subtitle={t("subtitle")} actions={<TeamMemberEditor />} />

      <Card
        title={t("count", { count: list.data?.totalItems ?? 0 })}
        extra={<span className="text-sm text-ink-muted">{t("subtitle")}</span>}
      >
        {!list.success ? (
          <p role="alert" className="text-ink-muted">{t("loadFailed")}</p>
        ) : members.length === 0 ? (
          <p className="text-ink-muted">{t("empty")}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {members.map((member) => (
              <li key={member.id} className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <TeamMemberPhoto member={member} />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink" dir="auto">{name(member)}</p>
                    <p className="truncate text-sm text-ink-muted" dir="auto">{title(member) || "—"}</p>
                    <p className="text-xs text-ink-muted">{t("order")}: <span className="font-mono">{member.displayOrder}</span></p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <StatusBadge status={member.isPublished ? "Active" : "Pending"} label={member.isPublished ? t("published") : t("draft")} />
                  <PublishToggle member={member} />
                  <TeamMemberEditor member={member} />
                  <DeleteButton path={`team/${member.id}`} back="/team" size="sm" />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
