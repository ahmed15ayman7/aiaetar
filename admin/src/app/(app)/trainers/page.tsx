import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import { DeleteButton } from "@/components/delete-button";
import { PublishToggle, TrainerEditor, TrainerPhoto, type Trainer } from "@/components/trainers/trainer-editor";
import { Card, PageHead, StatusBadge } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";

type Page = { items: Trainer[]; totalItems: number };

// The trainers page's copy, kept here. Only a published profile reaches the site; the list says which is which.
export default async function TrainersPage() {
  const me = await currentUser();
  if (!me.permissions.includes("content.manage")) notFound();
  const [t, locale] = await Promise.all([getTranslations("trainers"), getLocale()]);
  const list = await backendGet<Page>("trainers?pageSize=100");
  const trainers = list.success ? list.data?.items ?? [] : [];
  const name = (x: Trainer) => (locale === "ar" && x.fullNameAr ? x.fullNameAr : x.fullName);
  const title = (x: Trainer) => (locale === "ar" && x.titleAr ? x.titleAr : x.title);

  return (
    <div className="flex flex-col gap-6">
      <PageHead title={t("title")} subtitle={t("subtitle")} actions={<TrainerEditor />} />

      <Card
        title={t("count", { count: list.data?.totalItems ?? 0 })}
        extra={<span className="text-sm text-ink-muted">{t("subtitle")}</span>}
      >
        {!list.success ? (
          <p role="alert" className="text-ink-muted">{t("loadFailed")}</p>
        ) : trainers.length === 0 ? (
          <p className="text-ink-muted">{t("empty")}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {trainers.map((trainer) => (
              <li key={trainer.id} className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <TrainerPhoto trainer={trainer} />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink" dir="auto">{name(trainer)}</p>
                    <p className="truncate text-sm text-ink-muted" dir="auto">{title(trainer) || "—"}</p>
                    <p className="text-xs text-ink-muted">{t("order")}: <span className="font-mono">{trainer.displayOrder}</span></p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <StatusBadge status={trainer.isPublished ? "Active" : "Pending"} label={trainer.isPublished ? t("published") : t("draft")} />
                  <PublishToggle trainer={trainer} />
                  <TrainerEditor trainer={trainer} />
                  <DeleteButton path={`trainers/${trainer.id}`} back="/trainers" size="sm" />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
